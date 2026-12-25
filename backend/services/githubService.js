const axios = require('axios');

const DEFAULT_USERNAME = process.env.GITHUB_USERNAME || 'firisha2504';
const GITHUB_API_BASE = 'https://api.github.com';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const REQUEST_TIMEOUT_MS = 8000;

// In-memory cache keyed by normalized lowercase username
const cache = new Map();

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Firomsa-Portfolio-Backend',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  // Optional server-side token (never exposed to frontend)
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function normalizeUsername(username) {
  const cleaned = String(username || DEFAULT_USERNAME).trim();
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(cleaned)) {
    return DEFAULT_USERNAME;
  }
  return cleaned;
}

/**
 * Accepts only valid http:// or https:// URLs for live demos and links.
 */
function sanitizeHttpUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;

  // If GitHub homepage omits protocol (e.g. "firo.pro.et"), normalize to https://
  const candidate = /^https?:\/\//i.test(value)
    ? value
    : /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(value)
      ? `https://${value}`
      : '';

  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractRateLimit(headers = {}) {
  const limit = headers['x-ratelimit-limit'];
  const remaining = headers['x-ratelimit-remaining'];
  const reset = headers['x-ratelimit-reset'];
  return {
    limit: limit !== undefined ? Number(limit) : null,
    remaining: remaining !== undefined ? Number(remaining) : null,
    reset_at: reset ? new Date(Number(reset) * 1000).toISOString() : null,
  };
}

function normalizeRepo(repo) {
  return {
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name || `${repo.owner?.login || DEFAULT_USERNAME}/${repo.name}`,
    github_description: repo.description || '',
    description: repo.description || '',
    html_url: sanitizeHttpUrl(repo.html_url) || `https://github.com/${DEFAULT_USERNAME}/${repo.name}`,
    homepage: sanitizeHttpUrl(repo.homepage),
    language: repo.language || null,
    stargazers_count: Number(repo.stargazers_count || 0),
    forks_count: Number(repo.forks_count || 0),
    watchers_count: Number(repo.watchers_count || 0),
    open_issues_count: Number(repo.open_issues_count || 0),
    topics: Array.isArray(repo.topics) ? repo.topics : [],
    archived: Boolean(repo.archived),
    fork: Boolean(repo.fork),
    default_branch: repo.default_branch || 'main',
    created_at: repo.created_at || null,
    updated_at: repo.updated_at || null,
    pushed_at: repo.pushed_at || repo.updated_at || null,
  };
}

function normalizeProfile(profile) {
  if (!profile) return null;
  return {
    login: profile.login,
    name: profile.name || profile.login,
    bio: profile.bio || null,
    avatar_url: sanitizeHttpUrl(profile.avatar_url),
    html_url: sanitizeHttpUrl(profile.html_url),
    public_repos: Number(profile.public_repos ?? 0),
    followers: Number(profile.followers ?? 0),
    following: Number(profile.following ?? 0),
    created_at: profile.created_at || null,
  };
}

function createServiceError(message, statusCode = 502, extra = {}) {
  const err = new Error(message);
  err.statusCode = statusCode;
  Object.assign(err, extra);
  return err;
}

function isRateLimitError(err) {
  const status = err?.response?.status;
  if (status === 429) return true;
  if (status === 403) {
    const remaining = err.response?.headers?.['x-ratelimit-remaining'];
    const msg = String(err.response?.data?.message || '').toLowerCase();
    return remaining === '0' || msg.includes('rate limit');
  }
  return false;
}

function getCacheEntry(username) {
  return cache.get(normalizeUsername(username).toLowerCase()) || null;
}

function clearCache(username) {
  if (username) {
    cache.delete(normalizeUsername(username).toLowerCase());
  } else {
    cache.clear();
  }
}

/**
 * Fetches GitHub repositories and profile stats with 15-minute caching.
 * Gracefully falls back to stale cache if GitHub API is rate-limited or unreachable.
 */
async function fetchGitHubData(username, { forceRefresh = false, autoSync = true, client = axios } = {}) {
  const cleanUser = normalizeUsername(username);
  const key = cleanUser.toLowerCase();
  const now = Date.now();
  const existing = cache.get(key);

  const isFresh = existing && now - existing.fetchedAt < CACHE_TTL_MS;

  // Serve cached data when fresh, OR when auto-sync is disabled and we already have a snapshot
  if (existing && !forceRefresh && (isFresh || !autoSync)) {
    return {
      repos: existing.repos,
      profile: existing.profile,
      cached: true,
      stale: !isFresh,
      fetched_at: new Date(existing.fetchedAt).toISOString(),
      cache_expires_at: new Date(existing.fetchedAt + CACHE_TTL_MS).toISOString(),
      rate_limit: existing.rateLimit || null,
      warning: !isFresh && !autoSync ? 'Automatic syncing is disabled; showing last cached snapshot.' : null,
    };
  }

  try {
    const headers = buildHeaders();
    const [reposRes, profileRes] = await Promise.all([
      client.get(`${GITHUB_API_BASE}/users/${encodeURIComponent(cleanUser)}/repos`, {
        headers,
        params: { per_page: 100, sort: 'updated', direction: 'desc' },
        timeout: REQUEST_TIMEOUT_MS,
      }),
      client
        .get(`${GITHUB_API_BASE}/users/${encodeURIComponent(cleanUser)}`, {
          headers,
          timeout: REQUEST_TIMEOUT_MS,
        })
        .catch(() => null),
    ]);

    const rawRepos = Array.isArray(reposRes?.data) ? reposRes.data : [];
    const repos = rawRepos.map(normalizeRepo);
    const profile = profileRes?.data ? normalizeProfile(profileRes.data) : (existing?.profile || null);
    const rateLimit = extractRateLimit(reposRes?.headers || {});

    const entry = {
      repos,
      profile,
      rateLimit,
      fetchedAt: Date.now(),
    };
    cache.set(key, entry);

    return {
      repos,
      profile,
      cached: false,
      stale: false,
      fetched_at: new Date(entry.fetchedAt).toISOString(),
      cache_expires_at: new Date(entry.fetchedAt + CACHE_TTL_MS).toISOString(),
      rate_limit: rateLimit,
      warning: null,
    };
  } catch (err) {
    const rateLimited = isRateLimitError(err);
    const status = err?.response?.status;
    const rateLimit = extractRateLimit(err?.response?.headers || {});

    const warningMessage = rateLimited
      ? 'GitHub API rate limit reached. Showing cached data until the limit resets.'
      : status === 404
        ? `GitHub user "${cleanUser}" was not found.`
        : 'GitHub API is temporarily unavailable. Showing cached data if available.';

    // Gracefully serve stale cached snapshot if we have one
    if (existing && status !== 404) {
      return {
        repos: existing.repos,
        profile: existing.profile,
        cached: true,
        stale: true,
        fetched_at: new Date(existing.fetchedAt).toISOString(),
        cache_expires_at: new Date(existing.fetchedAt + CACHE_TTL_MS).toISOString(),
        rate_limit: rateLimit.limit !== null ? rateLimit : existing.rateLimit || null,
        warning: warningMessage,
      };
    }

    if (rateLimited) {
      throw createServiceError(
        'GitHub API rate limit exceeded. Please try again later.',
        429,
        { rate_limit: rateLimit, code: 'GITHUB_RATE_LIMIT' }
      );
    }

    if (status === 404) {
      throw createServiceError(`GitHub user "${cleanUser}" not found.`, 404, { code: 'GITHUB_NOT_FOUND' });
    }

    throw createServiceError(
      'Unable to reach the GitHub API right now. Please try again shortly.',
      503,
      { code: 'GITHUB_UNAVAILABLE' }
    );
  }
}

function normalizeRepoUrlKey(url) {
  return String(url || '')
    .trim()
    .toLowerCase()
    .replace(/\/+$/, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
}

/**
 * Merges GitHub API repositories with MySQL overrides and links to manually curated projects.
 */
function mergeReposWithOverrides(repos = [], overrides = [], projects = []) {
  const overrideMap = new Map();
  overrides.forEach((o) => {
    if (o && o.repo_name) {
      overrideMap.set(String(o.repo_name).toLowerCase(), o);
    }
  });

  // Index manually curated portfolio projects by normalized GitHub URL and trailing repo name
  const projectByUrl = new Map();
  projects.forEach((p) => {
    if (!p || !p.github_link) return;
    const key = normalizeRepoUrlKey(p.github_link);
    if (key) projectByUrl.set(key, p);
  });

  return repos.map((repo) => {
    const ov = overrideMap.get(String(repo.name).toLowerCase()) || null;
    const repoUrlKey = normalizeRepoUrlKey(repo.html_url);
    const linked = projectByUrl.get(repoUrlKey) || null;
    const customDescription = ov?.custom_description ? String(ov.custom_description).trim() : '';

    return {
      ...repo,
      description: customDescription || repo.github_description || '',
      custom_description: customDescription || null,
      cover_image_url: ov?.cover_image_url || null,
      is_featured: Boolean(ov?.is_featured),
      is_hidden: Boolean(ov?.is_hidden),
      display_order: Number(ov?.display_order || 0),
      has_override: Boolean(ov),
      linked_project: linked
        ? { id: linked.id, title: linked.title, slug: linked.slug || String(linked.id) }
        : null,
    };
  });
}

function filterAndSortRepos(repos = [], options = {}) {
  const {
    includeForks = false,
    includeArchived = false,
    includeHidden = false,
    language = '',
    search = '',
    sort = 'updated',
  } = options;

  const langQuery = String(language || '').trim().toLowerCase();
  const searchQuery = String(search || '').trim().toLowerCase();

  const filtered = repos.filter((repo) => {
    if (!includeHidden && repo.is_hidden) return false;
    if (!includeForks && repo.fork) return false;
    if (!includeArchived && repo.archived) return false;
    if (langQuery && String(repo.language || '').toLowerCase() !== langQuery) return false;
    if (searchQuery) {
      const haystack = [
        repo.name,
        repo.description,
        repo.language,
        ...(Array.isArray(repo.topics) ? repo.topics : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchQuery)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    // Always prioritize featured repos first
    if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;

    // Respect explicit positive display_order when set by admin
    const aOrder = a.display_order > 0 ? a.display_order : Number.MAX_SAFE_INTEGER;
    const bOrder = b.display_order > 0 ? b.display_order : Number.MAX_SAFE_INTEGER;
    if (aOrder !== bOrder) return aOrder - bOrder;

    switch (sort) {
      case 'stars':
        return (b.stargazers_count - a.stargazers_count) || (new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
      case 'forks':
        return (b.forks_count - a.forks_count) || (new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
      case 'name':
        return a.name.localeCompare(b.name);
      case 'updated':
      default:
        return new Date(b.pushed_at || b.updated_at || 0) - new Date(a.pushed_at || a.updated_at || 0);
    }
  });

  return filtered;
}

module.exports = {
  DEFAULT_USERNAME,
  CACHE_TTL_MS,
  normalizeUsername,
  sanitizeHttpUrl,
  normalizeRepo,
  normalizeProfile,
  fetchGitHubData,
  mergeReposWithOverrides,
  filterAndSortRepos,
  getCacheEntry,
  clearCache,
};
