const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const ensureUpgradeSchema = require('../config/ensureSchema');

function parseBool(val, defaultVal = true) {
  if (val === undefined || val === null || val === '') return defaultVal;
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1' || val === 1;
}

async function resolveUploadedImage(req, fallbackUrl = null) {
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

/* ==================== DESIGN GALLERY ==================== */
exports.getDesigns = async (req, res, next) => {
  try {
    const category = req.query.category;
    let sql = 'SELECT * FROM design_items WHERE published = TRUE';
    const params = [];
    if (category && category !== 'All') {
      sql += ' AND category = ?';
      params.push(category);
    }
    sql += ' ORDER BY display_order ASC, created_at DESC';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getAllDesigns = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM design_items ORDER BY display_order ASC, created_at DESC');
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.createDesign = async (req, res, next) => {
  try {
    const { title, category, description, client_name, tools, display_order, published } = req.body;
    const image_url = await resolveUploadedImage(req, req.body.image_url || '');
    if (!title || !category || !image_url) {
      return res.status(400).json({ success: false, message: 'Title, category, and image are required.' });
    }
    const [result] = await db.query(
      `INSERT INTO design_items (title, category, description, image_url, client_name, tools, display_order, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [title.trim(), category.trim(), description || null, image_url, client_name || null, tools || null, Number(display_order) || 0, parseBool(published, true)]
    );
    res.status(201).json({ success: true, message: 'Design item created', id: result.insertId });
  } catch (error) {
    next(error);
  }
};

exports.updateDesign = async (req, res, next) => {
  try {
    const [existing] = await db.query('SELECT image_url FROM design_items WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ success: false, message: 'Design item not found' });
    const { title, category, description, client_name, tools, display_order, published } = req.body;
    const image_url = await resolveUploadedImage(req, req.body.image_url || existing[0].image_url);
    await db.query(
      `UPDATE design_items
       SET title = ?, category = ?, description = ?, image_url = ?, client_name = ?, tools = ?, display_order = ?, published = ?
       WHERE id = ?`,
      [title.trim(), category.trim(), description || null, image_url, client_name || null, tools || null, Number(display_order) || 0, parseBool(published, true), req.params.id]
    );
    res.json({ success: true, message: 'Design item updated' });
  } catch (error) {
    next(error);
  }
};

exports.deleteDesign = async (req, res, next) => {
  try {
    await db.query('DELETE FROM design_items WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Design item deleted' });
  } catch (error) {
    next(error);
  }
};

/* ==================== SERVICES ==================== */
exports.getServices = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM services WHERE published = TRUE ORDER BY display_order ASC, id ASC');
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getAllServices = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM services ORDER BY display_order ASC, id ASC');
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.createService = async (req, res, next) => {
  try {
    const { title, description, icon, deliverables, display_order, published } = req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required.' });
    }
    const [result] = await db.query(
      `INSERT INTO services (title, description, icon, deliverables, display_order, published)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title.trim(), description.trim(), icon || '⚡', deliverables || null, Number(display_order) || 0, parseBool(published, true)]
    );
    res.status(201).json({ success: true, message: 'Service created', id: result.insertId });
  } catch (error) {
    next(error);
  }
};

exports.updateService = async (req, res, next) => {
  try {
    const { title, description, icon, deliverables, display_order, published } = req.body;
    await db.query(
      `UPDATE services SET title = ?, description = ?, icon = ?, deliverables = ?, display_order = ?, published = ?
       WHERE id = ?`,
      [title.trim(), description.trim(), icon || '⚡', deliverables || null, Number(display_order) || 0, parseBool(published, true), req.params.id]
    );
    res.json({ success: true, message: 'Service updated' });
  } catch (error) {
    next(error);
  }
};

exports.deleteService = async (req, res, next) => {
  try {
    await db.query('DELETE FROM services WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Service deleted' });
  } catch (error) {
    next(error);
  }
};

/* ==================== TIMELINE (Education, Experience, Certifications) ==================== */
exports.getTimeline = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM timeline_items WHERE published = TRUE ORDER BY display_order ASC, id DESC');
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getAllTimeline = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM timeline_items ORDER BY display_order ASC, id DESC');
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.createTimeline = async (req, res, next) => {
  try {
    const { type, title, organization, period, description, display_order, published } = req.body;
    const validTypes = ['education', 'experience', 'freelance', 'certification', 'achievement'];
    const safeType = validTypes.includes(type) ? type : 'experience';
    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required.' });
    }
    const [result] = await db.query(
      `INSERT INTO timeline_items (type, title, organization, period, description, display_order, published)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [safeType, title.trim(), organization || null, period || null, description || null, Number(display_order) || 0, parseBool(published, true)]
    );
    res.status(201).json({ success: true, message: 'Timeline item created', id: result.insertId });
  } catch (error) {
    next(error);
  }
};

exports.updateTimeline = async (req, res, next) => {
  try {
    const { type, title, organization, period, description, display_order, published } = req.body;
    const validTypes = ['education', 'experience', 'freelance', 'certification', 'achievement'];
    const safeType = validTypes.includes(type) ? type : 'experience';
    await db.query(
      `UPDATE timeline_items
       SET type = ?, title = ?, organization = ?, period = ?, description = ?, display_order = ?, published = ?
       WHERE id = ?`,
      [safeType, title.trim(), organization || null, period || null, description || null, Number(display_order) || 0, parseBool(published, true), req.params.id]
    );
    res.json({ success: true, message: 'Timeline item updated' });
  } catch (error) {
    next(error);
  }
};

exports.deleteTimeline = async (req, res, next) => {
  try {
    await db.query('DELETE FROM timeline_items WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Timeline item deleted' });
  } catch (error) {
    next(error);
  }
};

/* ==================== TESTIMONIALS ==================== */
exports.getTestimonials = async (req, res, next) => {
  try {
    // Explicit column list: NEVER expose private client email publicly
    const [rows] = await db.query(
      `SELECT id, name, role, company, quote, project_title, photo_url, rating,
              status, is_featured, created_by, published, approved_at, created_at, updated_at
       FROM testimonials
       WHERE published = TRUE AND COALESCE(status, 'APPROVED') = 'APPROVED'
       ORDER BY COALESCE(is_featured, FALSE) DESC, COALESCE(approved_at, created_at) DESC`
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getAllTestimonials = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM testimonials ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.createTestimonial = async (req, res, next) => {
  try {
    const { name, role, company, quote, project_title, rating, published } = req.body;
    if (!name || !quote) {
      return res.status(400).json({ success: false, message: 'Name and quote are required.' });
    }
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const [result] = await db.query(
      `INSERT INTO testimonials (name, role, company, quote, project_title, rating, published)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name.trim(), role || null, company || null, quote.trim(), project_title || null, safeRating, parseBool(published, true)]
    );
    res.status(201).json({ success: true, message: 'Testimonial created', id: result.insertId });
  } catch (error) {
    next(error);
  }
};

exports.updateTestimonial = async (req, res, next) => {
  try {
    const { name, role, company, quote, project_title, rating, published } = req.body;
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
    await db.query(
      `UPDATE testimonials
       SET name = ?, role = ?, company = ?, quote = ?, project_title = ?, rating = ?, published = ?
       WHERE id = ?`,
      [name.trim(), role || null, company || null, quote.trim(), project_title || null, safeRating, parseBool(published, true), req.params.id]
    );
    res.json({ success: true, message: 'Testimonial updated' });
  } catch (error) {
    next(error);
  }
};

exports.deleteTestimonial = async (req, res, next) => {
  try {
    await db.query('DELETE FROM testimonials WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Testimonial deleted' });
  } catch (error) {
    next(error);
  }
};

/* ==================== SITE SETTINGS (Availability, Social Links, SEO) ==================== */
exports.getSiteSettings = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM site_settings LIMIT 1');
    res.json({ success: true, data: rows[0] || {} });
  } catch (error) {
    next(error);
  }
};

exports.updateSiteSettings = async (req, res, next) => {
  try {
    const {
      stats_years,
      stats_projects,
      stats_clients,
      stats_technologies,
      contact_location,
      contact_email,
      contact_phone,
      social_github,
      social_linkedin,
      social_twitter,
      availability_status,
      availability_note,
      seo_title,
      seo_description,
      seo_og_image,
    } = req.body;

    const validAvail = ['available_freelance', 'open_opportunities', 'unavailable'];
    const safeAvail = validAvail.includes(availability_status) ? availability_status : 'open_opportunities';

    // Validate optional URL fields (allows http/https absolute URLs or root-relative paths for OG image)
    const isValidOptionalUrl = (val, allowRelative = false) => {
      if (!val || String(val).trim() === '') return true;
      const trimmed = String(val).trim();
      if (allowRelative && trimmed.startsWith('/')) {
        return /^\/[a-zA-Z0-9/_\-.%]+$/.test(trimmed);
      }
      try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch (_) {
        return false;
      }
    };

    if (!isValidOptionalUrl(seo_og_image, true)) {
      return res.status(400).json({
        success: false,
        message: 'Open Graph Preview Image URL must be a valid https:// URL or start with /images/.',
      });
    }
    if (!isValidOptionalUrl(social_github) || !isValidOptionalUrl(social_linkedin) || !isValidOptionalUrl(social_twitter)) {
      return res.status(400).json({
        success: false,
        message: 'Social profile links must be valid http:// or https:// URLs.',
      });
    }

    const saveQuery = async () => {
      const [existing] = await db.query('SELECT id FROM site_settings LIMIT 1');
      if (existing.length === 0) {
        await db.query(
          `INSERT INTO site_settings
           (stats_years, stats_projects, stats_clients, stats_technologies,
            contact_location, contact_email, contact_phone,
            social_github, social_linkedin, social_twitter,
            availability_status, availability_note, seo_title, seo_description, seo_og_image)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            Number(stats_years) || 5,
            Number(stats_projects) || 30,
            Number(stats_clients) || 15,
            Number(stats_technologies) || 10,
            contact_location || null,
            contact_email || null,
            contact_phone || null,
            social_github || null,
            social_linkedin || null,
            social_twitter || null,
            safeAvail,
            availability_note || null,
            seo_title || null,
            seo_description || null,
            seo_og_image || null,
          ]
        );
      } else {
        await db.query(
          `UPDATE site_settings
           SET stats_years = ?, stats_projects = ?, stats_clients = ?, stats_technologies = ?,
               contact_location = ?, contact_email = ?, contact_phone = ?,
               social_github = ?, social_linkedin = ?, social_twitter = ?,
               availability_status = ?, availability_note = ?,
               seo_title = ?, seo_description = ?, seo_og_image = ?
           WHERE id = ?`,
          [
            Number(stats_years) || 0,
            Number(stats_projects) || 0,
            Number(stats_clients) || 0,
            Number(stats_technologies) || 0,
            contact_location || null,
            contact_email || null,
            contact_phone || null,
            social_github || null,
            social_linkedin || null,
            social_twitter || null,
            safeAvail,
            availability_note || null,
            seo_title || null,
            seo_description || null,
            seo_og_image || null,
            existing[0].id,
          ]
        );
      }
    };

    try {
      await saveQuery();
    } catch (dbErr) {
      if (dbErr.code === 'ER_NO_SUCH_TABLE' || dbErr.code === 'ER_BAD_FIELD_ERROR') {
        await ensureUpgradeSchema();
        await saveQuery();
      } else {
        throw dbErr;
      }
    }

    res.json({ success: true, message: 'Site settings updated' });
  } catch (error) {
    next(error);
  }
};
