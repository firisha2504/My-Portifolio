const db = require('../config/db');
const cloudinary = require('../config/cloudinary');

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

    res.json({
      success: true,
      data: rows,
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
    res.json({ success: true, data: rows[0] });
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
