const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const ensureUpgradeSchema = require('../config/ensureSchema');
const {
  DEFAULT_USERNAME,
  normalizeUsername,
  sanitizeHttpUrl,
  fetchGitHubData,
  fetchContributionCalendar,
  mergeReposWithOverrides,
  filterAndSortRepos,
  clearCache,
} = require('../services/githubService');

function parseBool(val, defaultVal = false) {
  if (val === undefined || val === null || val === '') return defaultVal;
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1' || val === 1;
}

function isMissingSchemaError(err) {
  return err && (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_FIELD_ERROR');
}

const DEFAULT_SETTINGS = {
  username: DEFAULT_USERNAME,
  enabled: true,
  auto_sync: true,
  include_forks: false,
  include_archived: false,
  max_repos: 12,
  last_synced_at: null,
};

function formatSettingsRow(row) {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    id: row.id,
    username: normalizeUsername(row.username || DEFAULT_USERNAME),
    enabled: Boolean(row.enabled),
    auto_sync: Boolean(row.auto_sync),
    include_forks: Boolean(row.include_forks),
    include_archived: Boolean(row.include_archived),
    max_repos: Math.min(50, Math.max(1, Number(row.max_repos) || 12)),
    last_synced_at: row.last_synced_at || null,
  };
}

/**
 * Runs a sequential query safely; auto-creates missing upgrade tables once if needed.
 * Sequential execution respects the MySQL connectionLimit: 1 pool on free-tier hosting.
 */
async function withSchemaRetry(fn) {
  try {
    return await fn();
  } catch (err) {
    if (isMissingSchemaError(err)) {
      await ensureUpgradeSchema();
      return fn();
    }
    throw err;
  }
}

async function loadSettings() {
  try {
    const [rows] = await db.query('SELECT * FROM github_settings ORDER BY id ASC LIMIT 1');
    return formatSettingsRow(rows[0]);
  } catch (err) {
    if (isMissingSchemaError(err)) return { ...DEFAULT_SETTINGS };
    throw err;
  }
}

async function loadOverrides() {
  try {
    const [rows] = await db.query('SELECT * FROM github_repo_overrides ORDER BY display_order ASC, repo_name ASC');
    return rows || [];
  } catch (err) {
    if (isMissingSchemaError(err)) return [];
    throw err;
  }
}

async function loadLinkedProjects() {
  try {
    const [rows] = await db.query(
      'SELECT id, title, slug, github_link FROM projects WHERE github_link IS NOT NULL AND github_link != "" AND COALESCE(published, TRUE) = TRUE'
    );
    return rows || [];
  } catch {
    return [];
  }
}

async function recordSyncTimestamp(settings) {
  try {
    await withSchemaRetry(async () => {
      if (settings && settings.id) {
        await db.query('UPDATE github_settings SET last_synced_at = CURRENT_TIMESTAMP WHERE id = ?', [settings.id]);
      } else {
        await db.query(
          `INSERT INTO github_settings (username, enabled, auto_sync, include_forks, include_archived, max_repos, last_synced_at)
           VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          [
            settings.username,
            settings.enabled,
            settings.auto_sync,
            settings.include_forks,
            settings.include_archived,
            settings.max_repos,
          ]
        );
      }
    });
  } catch {
    // Non-fatal metadata update
  }
}

async function resolveCoverImageUrl(req, fallbackUrl) {
  if (!req.file) {
    if (fallbackUrl === '' || fallbackUrl === null) return null;
    if (fallbackUrl === undefined) return undefined;
    const valid = sanitizeHttpUrl(fallbackUrl);
    if (!valid) {
      const err = new Error('Cover image URL must be a valid http(s) URL.');
      err.statusCode = 400;
      throw err;
    }
    return valid;
  }

  const isCloudinaryConfigured =
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET &&
    process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name';

  if (isCloudinaryConfigured) {
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: 'portfolio/github-covers',
    });
    return result.secure_url;
  }

  const base = process.env.CLIENT_URL?.replace('3000', '5000') || 'http://localhost:5000';
  return `${base}/uploads/${req.file.filename}`;
}

/**
 * GET /api/github/repos
 * Public endpoint returning cached/filtered GitHub repositories merged with MySQL overrides.
 */
exports.getRepos = async (req, res, next) => {
  try {
    const settings = await loadSettings();
    const isAdmin = req.user?.role === 'admin';

    if (!settings.enabled && !isAdmin) {
      return res.json({
        success: true,
        enabled: false,
        data: [],
        profile: null,
        languages: [],
        settings,
        meta: {
          cached: false,
          stale: false,
          fetched_at: null,
          total: 0,
          total_unfiltered: 0,
          warning: null,
        },
      });
    }

    const overrides = await loadOverrides();
    const projects = await loadLinkedProjects();

    const forceRefresh = req.query.refresh === '1' && isAdmin;
    const result = await fetchGitHubData(settings.username, {
      forceRefresh,
      autoSync: settings.auto_sync,
    });

    if (!result.cached) {
      await recordSyncTimestamp(settings);
    }

    const merged = mergeReposWithOverrides(result.repos, overrides, projects);

    const includeForks =
      req.query.include_forks !== undefined
        ? parseBool(req.query.include_forks, settings.include_forks)
        : settings.include_forks;

    const includeArchived =
      req.query.include_archived !== undefined
        ? parseBool(req.query.include_archived, settings.include_archived)
        : settings.include_archived;

    const includeHidden = isAdmin && req.query.all === '1';

    // Available languages derived from visible, non-filtered repos for chips
    const baseVisible = filterAndSortRepos(merged, {
      includeForks,
      includeArchived,
      includeHidden,
    });

    const languages = Array.from(
      new Set(baseVisible.map((r) => r.language).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    const sort = ['updated', 'stars', 'forks', 'name'].includes(req.query.sort)
      ? req.query.sort
      : 'updated';

    const filtered = filterAndSortRepos(merged, {
      includeForks,
      includeArchived,
      includeHidden,
      language: req.query.language || '',
      search: req.query.search || '',
      sort,
    });

    const limitParam = parseInt(req.query.limit, 10);
    const applyLimit = !isAdmin && req.query.all !== '1';
    const maxCount = Number.isFinite(limitParam) && limitParam > 0
      ? Math.min(50, limitParam)
      : applyLimit
        ? settings.max_repos
        : filtered.length;

    const finalRepos = applyLimit || Number.isFinite(limitParam)
      ? filtered.slice(0, maxCount)
      : filtered;

    return res.json({
      success: true,
      enabled: settings.enabled,
      data: finalRepos,
      profile: result.profile,
      languages,
      settings: {
        username: settings.username,
        enabled: settings.enabled,
        auto_sync: settings.auto_sync,
        include_forks: settings.include_forks,
        include_archived: settings.include_archived,
        max_repos: settings.max_repos,
        last_synced_at: !result.cached ? new Date().toISOString() : settings.last_synced_at,
      },
      meta: {
        cached: result.cached,
        stale: result.stale,
        fetched_at: result.fetched_at,
        cache_expires_at: result.cache_expires_at,
        total: filtered.length,
        total_unfiltered: baseVisible.length,
        warning: result.warning,
      },
    });
  } catch (error) {
    if (error.statusCode && error.statusCode < 500) {
      return res.status(error.statusCode).json({
        success: false,
        code: error.code || 'GITHUB_ERROR',
        message: error.message,
        rate_limit: error.rate_limit || null,
      });
    }
    if (error.code === 'GITHUB_UNAVAILABLE') {
      return res.status(503).json({
        success: false,
        code: error.code,
        message: error.message,
      });
    }
    return next(error);
  }
};

/**
 * GET /api/github/profile
 * Public endpoint returning GitHub profile statistics (reuses 15-min cache).
 */
exports.getProfile = async (req, res, next) => {
  try {
    const settings = await loadSettings();
    if (!settings.enabled && req.user?.role !== 'admin') {
      return res.json({ success: true, enabled: false, data: null });
    }

    const result = await fetchGitHubData(settings.username, { autoSync: settings.auto_sync });
    return res.json({
      success: true,
      enabled: settings.enabled,
      data: result.profile,
      meta: {
        cached: result.cached,
        stale: result.stale,
        fetched_at: result.fetched_at,
        warning: result.warning,
      },
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        code: error.code || 'GITHUB_ERROR',
        message: error.message,
      });
    }
    return next(error);
  }
};

/**
 * GET /api/github/contributions
 * Public endpoint returning real 12-month GitHub contribution calendar data (cached 15 min).
 */
exports.getContributions = async (req, res, next) => {
  try {
    const settings = await loadSettings();
    const isAdmin = req.user?.role === 'admin';

    if (!settings.enabled && !isAdmin) {
      return res.json({
        success: true,
        enabled: false,
        data: null,
        meta: { cached: false, stale: false, fetched_at: null, warning: null },
      });
    }

    const forceRefresh = req.query.refresh === '1' && isAdmin;
    const result = await fetchContributionCalendar(settings.username, {
      forceRefresh,
      autoSync: settings.auto_sync,
    });

    return res.json({
      success: true,
      enabled: settings.enabled,
      data: {
        username: result.username,
        total: result.total,
        contributions: result.contributions,
      },
      meta: {
        source: result.source,
        cached: result.cached,
        stale: result.stale,
        fetched_at: result.fetched_at,
        cache_expires_at: result.cache_expires_at,
        warning: result.warning,
      },
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        code: error.code || 'GITHUB_CONTRIBUTIONS_ERROR',
        message: error.message,
      });
    }
    return next(error);
  }
};

/**
 * GET /api/github/admin/overview
 * Admin endpoint returning settings + ALL repositories (including forks, archived, hidden).
 */
exports.getAdminOverview = async (req, res, next) => {
  try {
    const settings = await loadSettings();
    const overrides = await loadOverrides();
    const projects = await loadLinkedProjects();

    let result = {
      repos: [],
      profile: null,
      cached: false,
      stale: false,
      fetched_at: null,
      cache_expires_at: null,
      rate_limit: null,
      warning: null,
    };

    try {
      result = await fetchGitHubData(settings.username, { autoSync: settings.auto_sync });
    } catch (err) {
      result.warning = err.message;
    }

    const merged = mergeReposWithOverrides(result.repos, overrides, projects);
    const ordered = filterAndSortRepos(merged, {
      includeForks: true,
      includeArchived: true,
      includeHidden: true,
      sort: 'updated',
    });

    return res.json({
      success: true,
      data: {
        settings,
        profile: result.profile,
        repos: ordered,
        meta: {
          cached: result.cached,
          stale: result.stale,
          fetched_at: result.fetched_at,
          cache_expires_at: result.cache_expires_at,
          rate_limit: result.rate_limit,
          warning: result.warning,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/github/admin/settings
 * Updates persistent GitHub integration settings in MySQL.
 */
exports.updateSettings = async (req, res, next) => {
  try {
    const current = await loadSettings();
    const body = req.body || {};

    const nextUsername = body.username !== undefined ? normalizeUsername(body.username) : current.username;
    const nextEnabled = body.enabled !== undefined ? parseBool(body.enabled, true) : current.enabled;
    const nextAutoSync = body.auto_sync !== undefined ? parseBool(body.auto_sync, true) : current.auto_sync;
    const nextIncludeForks = body.include_forks !== undefined ? parseBool(body.include_forks, false) : current.include_forks;
    const nextIncludeArchived = body.include_archived !== undefined ? parseBool(body.include_archived, false) : current.include_archived;
    const nextMaxRepos = body.max_repos !== undefined
      ? Math.min(50, Math.max(1, parseInt(body.max_repos, 10) || 12))
      : current.max_repos;

    await withSchemaRetry(async () => {
      if (current.id) {
        await db.query(
          `UPDATE github_settings
           SET username = ?, enabled = ?, auto_sync = ?, include_forks = ?, include_archived = ?, max_repos = ?
           WHERE id = ?`,
          [nextUsername, nextEnabled, nextAutoSync, nextIncludeForks, nextIncludeArchived, nextMaxRepos, current.id]
        );
      } else {
        await db.query(
          `INSERT INTO github_settings (username, enabled, auto_sync, include_forks, include_archived, max_repos)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [nextUsername, nextEnabled, nextAutoSync, nextIncludeForks, nextIncludeArchived, nextMaxRepos]
        );
      }
    });

    if (nextUsername.toLowerCase() !== current.username.toLowerCase()) {
      clearCache(current.username);
    }

    const updated = await loadSettings();
    return res.json({
      success: true,
      message: 'GitHub settings saved successfully.',
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/github/admin/sync
 * Manually refreshes the GitHub API cache and records last_synced_at.
 */
exports.syncNow = async (req, res, next) => {
  try {
    const settings = await loadSettings();
    const result = await fetchGitHubData(settings.username, { forceRefresh: true, autoSync: true });
    await recordSyncTimestamp(settings);

    const overrides = await loadOverrides();
    const projects = await loadLinkedProjects();
    const merged = mergeReposWithOverrides(result.repos, overrides, projects);
    const ordered = filterAndSortRepos(merged, {
      includeForks: true,
      includeArchived: true,
      includeHidden: true,
      sort: 'updated',
    });

    const refreshedSettings = await loadSettings();

    return res.json({
      success: true,
      message: result.warning || `Synced ${ordered.length} repositories from GitHub.`,
      data: {
        settings: refreshedSettings,
        profile: result.profile,
        repos: ordered,
        meta: {
          cached: result.cached,
          stale: result.stale,
          fetched_at: result.fetched_at,
          cache_expires_at: result.cache_expires_at,
          rate_limit: result.rate_limit,
          warning: result.warning,
        },
      },
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        code: error.code || 'GITHUB_ERROR',
        message: error.message,
      });
    }
    return next(error);
  }
};

/**
 * PUT /api/github/admin/repos/:repoName
 * Creates or updates per-repository portfolio overrides (featured, hidden, description, cover image, order).
 */
exports.updateRepoOverride = async (req, res, next) => {
  try {
    const repoName = String(req.params.repoName || '').trim();
    if (!repoName || repoName.length > 150) {
      return res.status(400).json({ success: false, message: 'Valid repository name is required.' });
    }

    const body = req.body || {};

    const existingRows = await withSchemaRetry(async () => {
      const [rows] = await db.query(
        'SELECT * FROM github_repo_overrides WHERE repo_name = ? LIMIT 1',
        [repoName]
      );
      return rows;
    });
    const current = existingRows[0] || null;

    const coverResult = await resolveCoverImageUrl(req, body.cover_image_url);
    const nextCoverImage =
      coverResult !== undefined ? coverResult : (current?.cover_image_url || null);

    const nextFeatured =
      body.is_featured !== undefined ? parseBool(body.is_featured, false) : Boolean(current?.is_featured);
    const nextHidden =
      body.is_hidden !== undefined ? parseBool(body.is_hidden, false) : Boolean(current?.is_hidden);
    const nextCustomDesc =
      body.custom_description !== undefined
        ? (String(body.custom_description || '').trim() || null)
        : (current?.custom_description || null);
    const nextOrder =
      body.display_order !== undefined
        ? Math.max(0, parseInt(body.display_order, 10) || 0)
        : Number(current?.display_order || 0);
    const nextFullName = body.repo_full_name || current?.repo_full_name || null;

    await withSchemaRetry(async () => {
      await db.query(
        `INSERT INTO github_repo_overrides
           (repo_name, repo_full_name, is_featured, is_hidden, custom_description, cover_image_url, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           repo_full_name = VALUES(repo_full_name),
           is_featured = VALUES(is_featured),
           is_hidden = VALUES(is_hidden),
           custom_description = VALUES(custom_description),
           cover_image_url = VALUES(cover_image_url),
           display_order = VALUES(display_order)`,
        [repoName, nextFullName, nextFeatured, nextHidden, nextCustomDesc, nextCoverImage, nextOrder]
      );
    });

    return res.json({
      success: true,
      message: `Saved settings for ${repoName}.`,
      data: {
        repo_name: repoName,
        repo_full_name: nextFullName,
        is_featured: nextFeatured,
        is_hidden: nextHidden,
        custom_description: nextCustomDesc,
        cover_image_url: nextCoverImage,
        display_order: nextOrder,
      },
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    return next(error);
  }
};

/**
 * DELETE /api/github/admin/repos/:repoName/override
 * Resets a repository back to its default GitHub data.
 */
exports.resetRepoOverride = async (req, res, next) => {
  try {
    const repoName = String(req.params.repoName || '').trim();
    await withSchemaRetry(async () => {
      await db.query('DELETE FROM github_repo_overrides WHERE repo_name = ?', [repoName]);
    });
    return res.json({ success: true, message: `Reset overrides for ${repoName}.` });
  } catch (error) {
    return next(error);
  }
};
