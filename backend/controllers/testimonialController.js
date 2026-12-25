const crypto = require('crypto');
const fs = require('fs');
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const ensureUpgradeSchema = require('../config/ensureSchema');

const VALID_REACTIONS = ['love', 'like', 'applause', 'awesome', 'amazing'];
const VALID_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'DRAFT'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp|gif)$/i;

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
 * Strips HTML tags and normalizes whitespace to reduce stored XSS risk.
 */
function sanitizePlainText(input, maxLen = 255) {
  if (input === undefined || input === null) return '';
  return String(input)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeHttpUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return null;
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function parseBool(val, defaultVal = false) {
  if (val === undefined || val === null || val === '') return defaultVal;
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1' || val === 1;
}

function parseOptionalRating(val) {
  if (val === undefined || val === null || val === '' || val === 'null') return null;
  const num = Number(val);
  if (!Number.isInteger(num) || num < 1 || num > 5) return undefined; // invalid
  return num;
}

function emptyReactionCounts() {
  return { love: 0, like: 0, applause: 0, awesome: 0, amazing: 0, total: 0 };
}

/**
 * Computes a salted HMAC-SHA256 hash so raw visitor IDs and IPs are never stored in MySQL.
 */
function getVisitorHash(req) {
  const secret = process.env.JWT_SECRET || 'fs-portfolio-reaction-salt';
  const rawVisitorId = String(req.headers['x-visitor-id'] || '').trim().slice(0, 100);
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown').trim();
  const ua = String(req.headers['user-agent'] || '').trim().slice(0, 120);
  const fingerprint = rawVisitorId ? `vid:${rawVisitorId}` : `ip:${ip}|ua:${ua}`;
  return crypto.createHmac('sha256', secret).update(fingerprint).digest('hex');
}

function cleanupTempFile(file) {
  if (file && file.path && fs.existsSync(file.path)) {
    try {
      fs.unlinkSync(file.path);
    } catch {}
  }
}

async function resolvePhotoUrl(req, fallbackUrl) {
  if (!req.file) {
    if (fallbackUrl === '' || fallbackUrl === null) return null;
    if (fallbackUrl === undefined) return undefined;
    const valid = sanitizeHttpUrl(fallbackUrl);
    if (!valid) {
      const err = new Error('Photo URL must be a valid http(s) URL.');
      err.statusCode = 400;
      throw err;
    }
    return valid;
  }

  if (req.file.size > MAX_PHOTO_BYTES || !ALLOWED_IMAGE_EXT.test(req.file.originalname || '')) {
    cleanupTempFile(req.file);
    const err = new Error('Photo must be JPG, JPEG, PNG, WEBP, or GIF and under 5 MB.');
    err.statusCode = 400;
    throw err;
  }

  const isCloudinaryConfigured =
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET &&
    process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name';

  if (isCloudinaryConfigured) {
    try {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: 'portfolio/testimonials',
      });
      cleanupTempFile(req.file);
      return result.secure_url;
    } catch (err) {
      cleanupTempFile(req.file);
      throw err;
    }
  }

  const base = process.env.CLIENT_URL?.replace('3000', '5000') || 'http://localhost:5000';
  return `${base}/uploads/${req.file.filename}`;
}

function formatTestimonial(row, reactionMap, viewerReactionMap, { includePrivate = false } = {}) {
  const counts = reactionMap.get(row.id) || emptyReactionCounts();
  const base = {
    id: row.id,
    name: row.name,
    company: row.company || null,
    position: row.role || null,
    role: row.role || null,
    project_name: row.project_title || null,
    project_title: row.project_title || null,
    photo_url: row.photo_url || null,
    review_text: row.quote,
    quote: row.quote,
    rating: row.rating ? Number(row.rating) : null,
    status: row.status || (row.published ? 'APPROVED' : 'DRAFT'),
    is_featured: Boolean(row.is_featured),
    published: Boolean(row.published),
    created_by: row.created_by || 'ADMIN',
    created_at: row.created_at,
    updated_at: row.updated_at,
    approved_at: row.approved_at || null,
    reactions: counts,
    viewer_reaction: viewerReactionMap ? viewerReactionMap.get(row.id) || null : null,
  };
  if (includePrivate) {
    base.email = row.email || null;
  }
  return base;
}

async function fetchReactionAggregates(ids = [], visitorHash = null) {
  const reactionMap = new Map();
  const viewerMap = new Map();
  if (!ids.length) return { reactionMap, viewerMap };

  try {
    const [countRows] = await db.query(
      `SELECT testimonial_id, reaction_type, COUNT(*) AS cnt
       FROM testimonial_reactions
       WHERE testimonial_id IN (?)
       GROUP BY testimonial_id, reaction_type`,
      [ids]
    );

    countRows.forEach((r) => {
      if (!reactionMap.has(r.testimonial_id)) {
        reactionMap.set(r.testimonial_id, emptyReactionCounts());
      }
      const entry = reactionMap.get(r.testimonial_id);
      if (r.reaction_type in entry) {
        const c = Number(r.cnt) || 0;
        entry[r.reaction_type] = c;
        entry.total += c;
      }
    });

    if (visitorHash) {
      const [myRows] = await db.query(
        `SELECT testimonial_id, reaction_type
         FROM testimonial_reactions
         WHERE testimonial_id IN (?) AND visitor_identifier_hash = ?`,
        [ids, visitorHash]
      );
      myRows.forEach((r) => viewerMap.set(r.testimonial_id, r.reaction_type));
    }
  } catch (err) {
    console.warn('[testimonials] Could not load reaction aggregates:', err.code || err.message);
  }

  return { reactionMap, viewerMap };
}

/* ==================== PUBLIC ENDPOINTS ==================== */

/**
 * GET /api/testimonials
 * Returns ONLY APPROVED & published testimonials with authoritative reaction counts.
 * NEVER exposes private client email addresses.
 */
exports.getPublicTestimonials = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));
    const offset = (page - 1) * limit;
    const visitorHash = getVisitorHash(req);

    const result = await withSchemaRetry(async () => {
      const [countRows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM testimonials
         WHERE COALESCE(status, 'APPROVED') = 'APPROVED' AND COALESCE(published, TRUE) = TRUE`
      );
      const total = Number(countRows[0]?.total || 0);

      const [rows] = await db.query(
        `SELECT id, name, role, company, quote, project_title, photo_url, rating,
                status, is_featured, created_by, published, approved_at, created_at, updated_at
         FROM testimonials
         WHERE COALESCE(status, 'APPROVED') = 'APPROVED' AND COALESCE(published, TRUE) = TRUE
         ORDER BY COALESCE(is_featured, FALSE) DESC, COALESCE(approved_at, created_at) DESC, id DESC
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      const ids = rows.map((r) => r.id);
      const { reactionMap, viewerMap } = await fetchReactionAggregates(ids, visitorHash);

      return {
        total,
        data: rows.map((row) => formatTestimonial(row, reactionMap, viewerMap, { includePrivate: false })),
      };
    });

    res.json({
      success: true,
      data: result.data,
      pagination: {
        page,
        limit,
        total: result.total,
        pages: Math.ceil(result.total / limit) || 1,
        hasMore: offset + result.data.length < result.total,
      },
    });
  } catch (error) {
    console.error('[testimonials] removeReaction failed:', error.code || error.message);
    next(error);
  }
};

/**
 * POST /api/testimonials
 * Client review submission — ALWAYS stored as PENDING & unpublished until Admin approves.
 */
exports.submitClientTestimonial = async (req, res, next) => {
  try {
    const body = req.body || {};

    // Honeypot anti-spam trap
    if (body.website && String(body.website).trim() !== '') {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Submission rejected.' });
    }

    const name = sanitizePlainText(body.name || body.full_name, 120);
    const email = sanitizePlainText(body.email, 255).toLowerCase();
    const company = sanitizePlainText(body.company, 120) || null;
    const position = sanitizePlainText(body.position || body.role, 120) || null;
    const projectName = sanitizePlainText(body.project_name || body.project_title, 150) || null;
    const reviewText = sanitizePlainText(body.review_text || body.quote, 1500);
    const rating = parseOptionalRating(body.rating);

    if (name.length < 2) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Full name is required (at least 2 characters).' });
    }
    if (!email || !EMAIL_RE.test(email)) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }
    if (reviewText.length < 15) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Please write at least 15 characters for your review.' });
    }
    if (rating === undefined) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5 stars.' });
    }

    // Duplicate submission protection (same email + same review text in last 24h)
    const duplicate = await withSchemaRetry(async () => {
      const [rows] = await db.query(
        `SELECT id FROM testimonials
         WHERE email = ? AND LOWER(TRIM(quote)) = LOWER(TRIM(?))
           AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
         LIMIT 1`,
        [email, reviewText]
      );
      return rows.length > 0;
    });

    if (duplicate) {
      cleanupTempFile(req.file);
      return res.status(409).json({
        success: false,
        message: 'It looks like you already submitted this review recently.',
      });
    }

    const photoUrl = await resolvePhotoUrl(req, body.photo_url);

    await withSchemaRetry(async () => {
      await db.query(
        `INSERT INTO testimonials
         (name, email, role, company, quote, project_title, photo_url, rating,
          status, is_featured, created_by, published, approved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', FALSE, 'CLIENT', FALSE, NULL)`,
        [name, email, position, company, reviewText, projectName, photoUrl || null, rating]
      );
    });

    res.status(201).json({
      success: true,
      message: 'Thank you! Your review has been submitted and is awaiting admin approval.',
    });
  } catch (error) {
    cleanupTempFile(req.file);
    if (error.statusCode === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

/**
 * POST /api/testimonials/:id/reactions
 * Adds, switches, or toggles off (clicking same reaction again) a visitor's reaction.
 */
exports.toggleReaction = async (req, res, next) => {
  try {
    const testimonialId = parseInt(req.params.id, 10);
    const reactionType = String(req.body?.reaction_type || '').trim().toLowerCase();

    if (!Number.isInteger(testimonialId) || testimonialId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }
    if (!VALID_REACTIONS.includes(reactionType)) {
      return res.status(400).json({ success: false, message: 'Invalid reaction type.' });
    }

    const visitorHash = getVisitorHash(req);

    const payload = await withSchemaRetry(async () => {
      // Only allow reactions on approved, published testimonials
      const [existsRows] = await db.query(
        `SELECT id FROM testimonials WHERE id = ? AND status = 'APPROVED' AND published = TRUE LIMIT 1`,
        [testimonialId]
      );
      if (existsRows.length === 0) return null;

      const [existing] = await db.query(
        `SELECT id, reaction_type FROM testimonial_reactions
         WHERE testimonial_id = ? AND visitor_identifier_hash = ? LIMIT 1`,
        [testimonialId, visitorHash]
      );

      let nextViewerReaction = reactionType;
      if (existing.length > 0 && existing[0].reaction_type === reactionType) {
        // Clicking the same reaction removes it
        await db.query('DELETE FROM testimonial_reactions WHERE id = ?', [existing[0].id]);
        nextViewerReaction = null;
      } else if (existing.length > 0) {
        // Change reaction
        await db.query(
          'UPDATE testimonial_reactions SET reaction_type = ? WHERE id = ?',
          [reactionType, existing[0].id]
        );
      } else {
        // Insert new reaction
        await db.query(
          `INSERT INTO testimonial_reactions (testimonial_id, visitor_identifier_hash, reaction_type)
           VALUES (?, ?, ?)`,
          [testimonialId, visitorHash, reactionType]
        );
      }

      const { reactionMap } = await fetchReactionAggregates([testimonialId], null);
      return {
        testimonial_id: testimonialId,
        reactions: reactionMap.get(testimonialId) || emptyReactionCounts(),
        viewer_reaction: nextViewerReaction,
      };
    });

    if (!payload) {
      return res.status(404).json({ success: false, message: 'Approved testimonial not found.' });
    }

    res.json({ success: true, data: payload });
  } catch (error) {
    console.error('[testimonials] toggleReaction failed:', error.code || error.message);
    next(error);
  }
};

/**
 * DELETE /api/testimonials/:id/reactions
 * Explicitly removes the current visitor's reaction.
 */
exports.removeReaction = async (req, res, next) => {
  try {
    const testimonialId = parseInt(req.params.id, 10);
    if (!Number.isInteger(testimonialId) || testimonialId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }

    const visitorHash = getVisitorHash(req);
    const reactions = await withSchemaRetry(async () => {
      await db.query(
        'DELETE FROM testimonial_reactions WHERE testimonial_id = ? AND visitor_identifier_hash = ?',
        [testimonialId, visitorHash]
      );
      const { reactionMap } = await fetchReactionAggregates([testimonialId], null);
      return reactionMap.get(testimonialId) || emptyReactionCounts();
    });

    res.json({
      success: true,
      data: {
        testimonial_id: testimonialId,
        reactions,
        viewer_reaction: null,
      },
    });
  } catch (error) {
    console.error('[testimonials] removeReaction failed:', error.code || error.message);
    next(error);
  }
};

/* ==================== ADMIN ENDPOINTS (PROTECTED) ==================== */

exports.adminListTestimonials = async (req, res, next) => {
  try {
    const statusFilter = String(req.query.status || '').trim().toUpperCase();
    const sourceFilter = String(req.query.source || '').trim().toUpperCase();
    const search = String(req.query.search || '').trim().toLowerCase();

    const result = await withSchemaRetry(async () => {
      const [rows] = await db.query(
        `SELECT * FROM testimonials
         ORDER BY
           CASE status WHEN 'PENDING' THEN 0 WHEN 'APPROVED' THEN 1 WHEN 'DRAFT' THEN 2 ELSE 3 END,
           COALESCE(is_featured, FALSE) DESC,
           created_at DESC`
      );
      const ids = rows.map((r) => r.id);
      const { reactionMap } = await fetchReactionAggregates(ids, null);
      const all = rows.map((r) => formatTestimonial(r, reactionMap, null, { includePrivate: true }));

      const stats = {
        total: all.length,
        pending: all.filter((t) => t.status === 'PENDING').length,
        approved: all.filter((t) => t.status === 'APPROVED').length,
        rejected: all.filter((t) => t.status === 'REJECTED').length,
        draft: all.filter((t) => t.status === 'DRAFT').length,
        featured: all.filter((t) => t.is_featured).length,
        reactions_total: all.reduce((sum, t) => sum + (t.reactions?.total || 0), 0),
        reactions_by_type: VALID_REACTIONS.reduce((acc, key) => {
          acc[key] = all.reduce((sum, t) => sum + (t.reactions?.[key] || 0), 0);
          return acc;
        }, {}),
      };

      const filtered = all.filter((t) => {
        if (VALID_STATUSES.includes(statusFilter) && t.status !== statusFilter) return false;
        if ((sourceFilter === 'CLIENT' || sourceFilter === 'ADMIN') && t.created_by !== sourceFilter) return false;
        if (search) {
          const hay = [t.name, t.email, t.company, t.position, t.project_name, t.review_text]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      return { stats, data: filtered };
    });

    res.json({ success: true, stats: result.stats, data: result.data });
  } catch (error) {
    console.error('[testimonials] adminListTestimonials failed:', error.code || error.message);
    next(error);
  }
};

exports.adminGetTestimonial = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }

    const item = await withSchemaRetry(async () => {
      const [rows] = await db.query('SELECT * FROM testimonials WHERE id = ? LIMIT 1', [id]);
      if (!rows.length) return null;
      const { reactionMap } = await fetchReactionAggregates([id], null);
      return formatTestimonial(rows[0], reactionMap, null, { includePrivate: true });
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    console.error('[testimonials] adminGetTestimonial failed:', error.code || error.message);
    next(error);
  }
};

exports.adminCreateTestimonial = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = sanitizePlainText(body.name, 120);
    const email = sanitizePlainText(body.email, 255).toLowerCase() || null;
    const company = sanitizePlainText(body.company, 120) || null;
    const position = sanitizePlainText(body.position || body.role, 120) || null;
    const projectName = sanitizePlainText(body.project_name || body.project_title, 150) || null;
    const reviewText = sanitizePlainText(body.review_text || body.quote, 1500);
    const rating = parseOptionalRating(body.rating);

    const requestedStatus = String(body.status || 'APPROVED').trim().toUpperCase();
    const status = VALID_STATUSES.includes(requestedStatus) ? requestedStatus : 'APPROVED';
    const isFeatured = parseBool(body.is_featured, false);
    const published = status === 'APPROVED';

    if (name.length < 2 || reviewText.length < 5) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Client name and review text are required.' });
    }
    if (email && !EMAIL_RE.test(email)) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (rating === undefined) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const photoUrl = await resolvePhotoUrl(req, body.photo_url);

    const insertId = await withSchemaRetry(async () => {
      const [result] = await db.query(
        `INSERT INTO testimonials
         (name, email, role, company, quote, project_title, photo_url, rating,
          status, is_featured, created_by, published, approved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ADMIN', ?, ${published ? 'NOW()' : 'NULL'})`,
        [name, email, position, company, reviewText, projectName, photoUrl || null, rating, status, isFeatured, published]
      );
      return result.insertId;
    });

    res.status(201).json({ success: true, message: 'Testimonial created.', id: insertId });
  } catch (error) {
    cleanupTempFile(req.file);
    if (error.statusCode === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

exports.adminUpdateTestimonial = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }

    const existing = await withSchemaRetry(async () => {
      const [rows] = await db.query('SELECT * FROM testimonials WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    });
    if (!existing) {
      cleanupTempFile(req.file);
      return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    }

    const body = req.body || {};
    const name = body.name !== undefined ? sanitizePlainText(body.name, 120) : existing.name;
    const email = body.email !== undefined ? (sanitizePlainText(body.email, 255).toLowerCase() || null) : existing.email;
    const company = body.company !== undefined ? (sanitizePlainText(body.company, 120) || null) : existing.company;
    const position = (body.position !== undefined || body.role !== undefined)
      ? (sanitizePlainText(body.position ?? body.role, 120) || null)
      : existing.role;
    const projectName = (body.project_name !== undefined || body.project_title !== undefined)
      ? (sanitizePlainText(body.project_name ?? body.project_title, 150) || null)
      : existing.project_title;
    const reviewText = (body.review_text !== undefined || body.quote !== undefined)
      ? sanitizePlainText(body.review_text ?? body.quote, 1500)
      : existing.quote;
    const rating = body.rating !== undefined ? parseOptionalRating(body.rating) : existing.rating;

    if (!name || !reviewText) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Name and review text are required.' });
    }
    if (email && !EMAIL_RE.test(email)) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (rating === undefined) {
      cleanupTempFile(req.file);
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const requestedStatus = body.status !== undefined
      ? String(body.status).trim().toUpperCase()
      : existing.status;
    const status = VALID_STATUSES.includes(requestedStatus) ? requestedStatus : existing.status;
    const published = status === 'APPROVED';
    const isFeatured = body.is_featured !== undefined
      ? parseBool(body.is_featured, false)
      : Boolean(existing.is_featured);

    const photoResult = await resolvePhotoUrl(req, body.photo_url);
    const nextPhoto = photoResult !== undefined ? photoResult : existing.photo_url;
    const nextApprovedAt = status === 'APPROVED' && !existing.approved_at ? new Date() : existing.approved_at;

    await withSchemaRetry(async () => {
      await db.query(
        `UPDATE testimonials
         SET name = ?, email = ?, role = ?, company = ?, quote = ?, project_title = ?,
             photo_url = ?, rating = ?, status = ?, is_featured = ?, published = ?, approved_at = ?
         WHERE id = ?`,
        [name, email, position, company, reviewText, projectName, nextPhoto, rating, status, isFeatured, published, nextApprovedAt, id]
      );
    });

    res.json({ success: true, message: 'Testimonial updated.' });
  } catch (error) {
    cleanupTempFile(req.file);
    if (error.statusCode === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

exports.adminUpdateStatus = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const status = String(req.body?.status || '').trim().toUpperCase();
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const published = status === 'APPROVED';
    const updated = await withSchemaRetry(async () => {
      const [result] = await db.query(
        `UPDATE testimonials
         SET status = ?,
             published = ?,
             approved_at = CASE
               WHEN ? = 'APPROVED' THEN COALESCE(approved_at, NOW())
               ELSE approved_at
             END
         WHERE id = ?`,
        [status, published, status, id]
      );
      return result.affectedRows > 0;
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    }

    res.json({ success: true, message: `Status updated to ${status}.`, data: { id, status, published } });
  } catch (error) {
    console.error('[testimonials] adminUpdateStatus failed:', error.code || error.message);
    next(error);
  }
};

exports.adminUpdateFeatured = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }
    const isFeatured = parseBool(req.body?.is_featured, false);

    const updated = await withSchemaRetry(async () => {
      const [result] = await db.query(
        'UPDATE testimonials SET is_featured = ? WHERE id = ?',
        [isFeatured, id]
      );
      return result.affectedRows > 0;
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    }

    res.json({
      success: true,
      message: isFeatured ? 'Testimonial featured.' : 'Testimonial unfeatured.',
      data: { id, is_featured: isFeatured },
    });
  } catch (error) {
    console.error('[testimonials] adminUpdateFeatured failed:', error.code || error.message);
    next(error);
  }
};

exports.adminDeleteTestimonial = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }

    const deleted = await withSchemaRetry(async () => {
      const [result] = await db.query('DELETE FROM testimonials WHERE id = ?', [id]);
      return result.affectedRows > 0;
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    }

    res.json({ success: true, message: 'Testimonial deleted.' });
  } catch (error) {
    console.error('[testimonials] adminDeleteTestimonial failed:', error.code || error.message);
    next(error);
  }
};

module.exports.VALID_REACTIONS = VALID_REACTIONS;
module.exports.VALID_STATUSES = VALID_STATUSES;
module.exports.sanitizePlainText = sanitizePlainText;
module.exports.emptyReactionCounts = emptyReactionCounts;
