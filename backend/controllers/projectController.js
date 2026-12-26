const crypto = require('crypto');
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const ensureUpgradeSchema = require('../config/ensureSchema');

const VALID_REACTIONS = ['love', 'like', 'applause', 'awesome', 'amazing'];

function emptyReactionCounts() {
  return { love: 0, like: 0, applause: 0, awesome: 0, amazing: 0, total: 0 };
}

function getVisitorHash(req) {
  const secret = process.env.JWT_SECRET || 'fs-portfolio-reaction-salt';
  const rawVisitorId = String(req.headers['x-visitor-id'] || '').trim().slice(0, 100);
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown').trim();
  const ua = String(req.headers['user-agent'] || '').trim().slice(0, 120);
  const fingerprint = rawVisitorId ? `vid:${rawVisitorId}` : `ip:${ip}|ua:${ua}`;
  return crypto.createHmac('sha256', secret).update(fingerprint).digest('hex');
}

function isMissingSchemaError(err) {
  return err && (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_FIELD_ERROR');
}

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

/**
 * Fetches aggregated reaction counts and current visitor's active reaction sequentially
 * (respecting connectionLimit: 1 on free-tier MySQL).
 */
async function fetchProjectReactionAggregates(projectIds, visitorHash) {
  const reactionMap = new Map();
  const viewerReactionMap = new Map();

  if (!projectIds || projectIds.length === 0) {
    return { reactionMap, viewerReactionMap };
  }

  try {
    const [countRows] = await db.query(
      `SELECT project_id, reaction_type, COUNT(*) AS cnt
       FROM project_reactions
       WHERE project_id IN (?)
       GROUP BY project_id, reaction_type`,
      [projectIds]
    );

    countRows.forEach((row) => {
      if (!reactionMap.has(row.project_id)) {
        reactionMap.set(row.project_id, emptyReactionCounts());
      }
      const bucket = reactionMap.get(row.project_id);
      if (Object.prototype.hasOwnProperty.call(bucket, row.reaction_type)) {
        const c = Number(row.cnt) || 0;
        bucket[row.reaction_type] = c;
        bucket.total += c;
      }
    });

    if (visitorHash) {
      const [viewerRows] = await db.query(
        `SELECT project_id, reaction_type
         FROM project_reactions
         WHERE project_id IN (?) AND visitor_identifier_hash = ?`,
        [projectIds, visitorHash]
      );
      viewerRows.forEach((row) => {
        viewerReactionMap.set(row.project_id, row.reaction_type);
      });
    }
  } catch (err) {
    if (!isMissingSchemaError(err)) {
      throw err;
    }
  }

  return { reactionMap, viewerReactionMap };
}

function attachReactions(rows, reactionMap, viewerReactionMap) {
  return rows.map((row) => ({
    ...row,
    reactions: reactionMap.get(row.id) || emptyReactionCounts(),
    viewer_reaction: viewerReactionMap.get(row.id) || null,
  }));
}

function toSlug(input = '') {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
}

function parseBool(val, defaultVal = false) {
  if (val === undefined || val === null || val === '') return defaultVal;
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1' || val === 1;
}

async function resolveImageUrl(req, fallbackUrl) {
  if (!req.file) return fallbackUrl;

  const isCloudinaryConfigured =
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET &&
    process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name';

  if (isCloudinaryConfigured) {
    const result = await cloudinary.uploader.upload(req.file.path);
    return result.secure_url;
  }
  const base = process.env.CLIENT_URL?.replace('3000', '5000') || 'http://localhost:5000';
  return `${base}/uploads/${req.file.filename}`;
}

exports.getProjects = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const offset = (page - 1) * limit;
    const includeUnpublished = req.query.all === '1' && req.user?.role === 'admin';

    const where = includeUnpublished ? '' : 'WHERE COALESCE(published, TRUE) = TRUE';
    const [rows] = await db.query(
      `SELECT * FROM projects ${where} ORDER BY COALESCE(is_featured, FALSE) DESC, created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    const [countResult] = await db.query(`SELECT COUNT(*) as total FROM projects ${where}`);

    const visitorHash = getVisitorHash(req);
    const ids = rows.map((r) => r.id);
    const { reactionMap, viewerReactionMap } = await fetchProjectReactionAggregates(ids, visitorHash);

    res.json({
      success: true,
      data: attachReactions(rows, reactionMap, viewerReactionMap),
      pagination: {
        page,
        limit,
        total: countResult[0].total,
        pages: Math.ceil(countResult[0].total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getProject = async (req, res, next) => {
  try {
    const param = String(req.params.id || '').trim();
    const isNumeric = /^\d+$/.test(param);

    let rows;
    if (isNumeric) {
      [rows] = await db.query('SELECT * FROM projects WHERE id = ?', [Number(param)]);
    } else {
      [rows] = await db.query('SELECT * FROM projects WHERE slug = ?', [param]);
    }

    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    const visitorHash = getVisitorHash(req);
    const { reactionMap, viewerReactionMap } = await fetchProjectReactionAggregates([rows[0].id], visitorHash);
    res.json({ success: true, data: attachReactions(rows, reactionMap, viewerReactionMap)[0] });
  } catch (error) {
    next(error);
  }
};

exports.createProject = async (req, res, next) => {
  try {
    const {
      title,
      description,
      tech_stack,
      github_link,
      live_link,
      slug,
      is_featured,
      published,
      role,
      problem,
      solution,
      features,
      architecture,
      challenges,
      screenshots,
      seo_title,
      seo_description,
    } = req.body;

    const image_url = await resolveImageUrl(req, req.body.image_url || null);
    const finalSlug = toSlug(slug || title) || `project-${Date.now()}`;
    const featuredFlag = parseBool(is_featured, false);
    const publishedFlag = parseBool(published, true);

    if (featuredFlag) {
      await db.query('UPDATE projects SET is_featured = FALSE WHERE is_featured = TRUE');
    }

    const [result] = await db.query(
      `INSERT INTO projects
       (title, slug, description, tech_stack, github_link, live_link, image_url,
        is_featured, published, role, problem, solution, features, architecture,
        challenges, screenshots, seo_title, seo_description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        finalSlug,
        description,
        tech_stack || null,
        github_link || null,
        live_link || null,
        image_url,
        featuredFlag,
        publishedFlag,
        role || null,
        problem || null,
        solution || null,
        features || null,
        architecture || null,
        challenges || null,
        screenshots || null,
        seo_title || null,
        seo_description || null,
      ]
    );

    res.status(201).json({ success: true, message: 'Project created', id: result.insertId, slug: finalSlug });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A project with this slug already exists.' });
    }
    next(error);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const id = req.params.id;
    const {
      title,
      description,
      tech_stack,
      github_link,
      live_link,
      slug,
      is_featured,
      published,
      role,
      problem,
      solution,
      features,
      architecture,
      challenges,
      screenshots,
      seo_title,
      seo_description,
    } = req.body;

    const [existingRows] = await db.query('SELECT image_url, slug FROM projects WHERE id = ?', [id]);
    const current = existingRows[0] || {};
    const image_url = await resolveImageUrl(req, req.body.image_url ?? current.image_url ?? null);
    const finalSlug = slug ? toSlug(slug) : current.slug || toSlug(title);
    const featuredFlag = parseBool(is_featured, false);
    const publishedFlag = parseBool(published, true);

    if (featuredFlag) {
      await db.query('UPDATE projects SET is_featured = FALSE WHERE id != ?', [id]);
    }

    await db.query(
      `UPDATE projects
       SET title = ?, slug = ?, description = ?, tech_stack = ?, github_link = ?, live_link = ?, image_url = ?,
           is_featured = ?, published = ?, role = ?, problem = ?, solution = ?, features = ?,
           architecture = ?, challenges = ?, screenshots = ?, seo_title = ?, seo_description = ?
       WHERE id = ?`,
      [
        title,
        finalSlug || null,
        description,
        tech_stack || null,
        github_link || null,
        live_link || null,
        image_url,
        featuredFlag,
        publishedFlag,
        role || null,
        problem || null,
        solution || null,
        features || null,
        architecture || null,
        challenges || null,
        screenshots || null,
        seo_title || null,
        seo_description || null,
        id,
      ]
    );

    res.json({ success: true, message: 'Project updated', slug: finalSlug });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A project with this slug already exists.' });
    }
    next(error);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    await db.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/projects/:id/reactions
 * Returns server-authoritative reaction counts and current visitor's active reaction.
 */
exports.getProjectReactions = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid project ID.' });
    }

    const visitorHash = getVisitorHash(req);
    const payload = await withSchemaRetry(async () => {
      const [existsRows] = await db.query(
        'SELECT id FROM projects WHERE id = ? AND COALESCE(published, TRUE) = TRUE LIMIT 1',
        [projectId]
      );
      if (existsRows.length === 0) return null;

      const { reactionMap, viewerReactionMap } = await fetchProjectReactionAggregates([projectId], visitorHash);
      return {
        project_id: projectId,
        reactions: reactionMap.get(projectId) || emptyReactionCounts(),
        viewer_reaction: viewerReactionMap.get(projectId) || null,
      };
    });

    if (!payload) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    res.json({ success: true, data: payload });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/projects/:id/reactions
 * Adds, switches, or toggles off (clicking same reaction again) a visitor's reaction on a project.
 */
exports.toggleProjectReaction = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const reactionType = String(req.body?.reaction_type || '').trim().toLowerCase();

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid project ID.' });
    }
    if (!VALID_REACTIONS.includes(reactionType)) {
      return res.status(400).json({ success: false, message: 'Invalid reaction type.' });
    }

    const visitorHash = getVisitorHash(req);

    const payload = await withSchemaRetry(async () => {
      const [existsRows] = await db.query(
        'SELECT id FROM projects WHERE id = ? AND COALESCE(published, TRUE) = TRUE LIMIT 1',
        [projectId]
      );
      if (existsRows.length === 0) return null;

      const [existing] = await db.query(
        `SELECT id, reaction_type FROM project_reactions
         WHERE project_id = ? AND visitor_identifier_hash = ? LIMIT 1`,
        [projectId, visitorHash]
      );

      let nextViewerReaction = reactionType;
      if (existing.length > 0 && existing[0].reaction_type === reactionType) {
        await db.query('DELETE FROM project_reactions WHERE id = ?', [existing[0].id]);
        nextViewerReaction = null;
      } else if (existing.length > 0) {
        await db.query(
          'UPDATE project_reactions SET reaction_type = ? WHERE id = ?',
          [reactionType, existing[0].id]
        );
      } else {
        await db.query(
          `INSERT INTO project_reactions (project_id, visitor_identifier_hash, reaction_type)
           VALUES (?, ?, ?)`,
          [projectId, visitorHash, reactionType]
        );
      }

      const { reactionMap } = await fetchProjectReactionAggregates([projectId], null);
      return {
        project_id: projectId,
        reactions: reactionMap.get(projectId) || emptyReactionCounts(),
        viewer_reaction: nextViewerReaction,
      };
    });

    if (!payload) {
      return res.status(404).json({ success: false, message: 'Published project not found.' });
    }

    res.json({ success: true, data: payload });
  } catch (error) {
    console.error('[projects] toggleProjectReaction failed:', error.code || error.message);
    next(error);
  }
};

/**
 * DELETE /api/projects/:id/reactions
 * Removes the current visitor's reaction on a project.
 */
exports.removeProjectReaction = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid project ID.' });
    }

    const visitorHash = getVisitorHash(req);
    const payload = await withSchemaRetry(async () => {
      await db.query(
        'DELETE FROM project_reactions WHERE project_id = ? AND visitor_identifier_hash = ?',
        [projectId, visitorHash]
      );
      const { reactionMap } = await fetchProjectReactionAggregates([projectId], null);
      return {
        project_id: projectId,
        reactions: reactionMap.get(projectId) || emptyReactionCounts(),
        viewer_reaction: null,
      };
    });

    res.json({ success: true, data: payload });
  } catch (error) {
    console.error('[projects] removeProjectReaction failed:', error.code || error.message);
    next(error);
  }
};
