const path = require('path');
const fs = require('fs');
const axios = require('axios');
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const ensureUpgradeSchema = require('../config/ensureSchema');

const CV_DOWNLOAD_FILENAME = 'Firomsa_Abdi_Full_Stack_Developer_CV.pdf';

function isSafeExternalHttpUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    // Block SSRF targets (localhost / loopback / link-local / private IPv4)
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const ALLOWED_ABOUT_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_ABOUT_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_ABOUT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function isCloudinaryReady() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name'
  );
}

function safeUnlink(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
}

exports.getProfile = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM profile LIMIT 1');
    res.json({ success: true, data: rows[0] || {} });
  } catch (error) {
    next(error);
  }
};

exports.getResumeMeta = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT resume_link, updated_at FROM profile LIMIT 1');
    const row = rows[0] || {};
    const resumeLink = row.resume_link || '';
    if (!resumeLink) {
      return res.json({ success: true, data: { exists: false, resume_link: '', updated_at: row.updated_at || null } });
    }

    let sizeBytes = null;
    let fileUpdatedAt = row.updated_at || null;
    let format = /\.pdf(\?|$)/i.test(resumeLink) ? 'PDF' : 'Document';

    // Read real disk metadata only when stored locally in /uploads/
    const uploadMatch = resumeLink.match(/\/uploads\/([^/?#]+)$/);
    if (uploadMatch) {
      const safeName = path.basename(decodeURIComponent(uploadMatch[1]));
      const diskPath = path.join(__dirname, '..', 'uploads', safeName);
      if (fs.existsSync(diskPath)) {
        const stat = fs.statSync(diskPath);
        sizeBytes = stat.size;
        fileUpdatedAt = stat.mtime.toISOString();
      }
    }

    res.json({
      success: true,
      data: {
        exists: true,
        resume_link: resumeLink,
        format,
        sizeBytes,
        updated_at: fileUpdatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/profile/resume-download
 * Streams the actual resume PDF directly from local disk (/uploads/) or remote cloud storage
 * with proper Content-Disposition headers so direct downloads work on desktop & mobile
 * without browser cross-origin fetch/CORS failures.
 * Supports ?inline=1 for embedded PDF preview.
 */
exports.downloadResume = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT resume_link FROM profile LIMIT 1');
    const resumeLink = String(rows[0]?.resume_link || '').trim();

    if (!resumeLink) {
      return res.status(404).json({
        success: false,
        message: 'No resume PDF is currently published.',
      });
    }

    const disposition = req.query.inline === '1' ? 'inline' : 'attachment';
    const setPdfHeaders = (byteLength) => {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${CV_DOWNLOAD_FILENAME}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-cache');
      if (byteLength) res.setHeader('Content-Length', String(byteLength));
    };

    // 1. Check local backend uploads/ folder (also rescues legacy DB URLs saved with wrong frontend host)
    const uploadMatch = resumeLink.match(/\/uploads\/([^/?#]+)$/);
    if (uploadMatch) {
      const safeName = path.basename(decodeURIComponent(uploadMatch[1]));
      const diskPath = path.join(__dirname, '..', 'uploads', safeName);
      if (fs.existsSync(diskPath)) {
        const buffer = fs.readFileSync(diskPath);
        if (!buffer || buffer.length === 0) {
          return res.status(404).json({ success: false, message: 'Resume file is empty.' });
        }
        setPdfHeaders(buffer.length);
        return res.send(buffer);
      }
    }

    // 2. Fetch remote cloud PDF server-side (bypasses browser CORS blocks cleanly)
    if (!isSafeExternalHttpUrl(resumeLink)) {
      return res.status(404).json({
        success: false,
        message: 'Resume file could not be found. Please re-upload your PDF in the Admin Dashboard.',
      });
    }

    try {
      const upstream = await axios.get(resumeLink, {
        responseType: 'arraybuffer',
        timeout: 15000,
        maxContentLength: 15 * 1024 * 1024,
        validateStatus: (s) => s >= 200 && s < 300,
      });

      const contentType = String(upstream.headers?.['content-type'] || '').toLowerCase();
      const buffer = Buffer.from(upstream.data || []);

      if (buffer.length === 0) {
        return res.status(404).json({ success: false, message: 'The resume file appears to be empty.' });
      }

      // Guard against broken frontend URLs returning HTML index.html instead of a PDF
      const looksLikePdf =
        contentType.includes('pdf') ||
        buffer.slice(0, 5).toString('ascii') === '%PDF-';

      if (!looksLikePdf) {
        return res.status(404).json({
          success: false,
          message: 'The stored resume link does not point to a valid PDF file. Please re-upload your CV in the Admin Dashboard.',
        });
      }

      setPdfHeaders(buffer.length);
      return res.send(buffer);
    } catch (upstreamErr) {
      console.error('[resume-download] Upstream fetch failed:', upstreamErr.response?.status || upstreamErr.message);
      const status = upstreamErr.response?.status === 404 ? 404 : 502;
      return res.status(status).json({
        success: false,
        message:
          status === 404
            ? 'Resume file not found on storage. Please re-upload your CV in the Admin Dashboard.'
            : 'Unable to retrieve the resume PDF right now. Please try again shortly.',
      });
    }
  } catch (error) {
    console.error('[resume-download] Unexpected error:', error.message);
    return next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    console.log('Update profile request received');
    console.log('Body:', req.body);
    console.log('Files:', req.files);
    
    const { name, title, bio, resume_link } = req.body;
    
    // Get existing profile to preserve data if not uploading new files
    const [existing] = await db.query('SELECT * FROM profile LIMIT 1');
    let profile_image = existing.length > 0 ? existing[0].profile_image : null;
    let resume_file = existing.length > 0 ? existing[0].resume_link : resume_link;

    // Check if Cloudinary is configured
    const isCloudinaryConfigured = 
      process.env.CLOUDINARY_CLOUD_NAME && 
      process.env.CLOUDINARY_API_KEY && 
      process.env.CLOUDINARY_API_SECRET &&
      process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name';

    // Handle profile image upload
    if (req.files && req.files.profile_image) {
      if (isCloudinaryConfigured) {
        console.log('Uploading profile image to Cloudinary...');
        const result = await cloudinary.uploader.upload(req.files.profile_image[0].path);
        profile_image = result.secure_url;
        console.log('Profile image uploaded:', profile_image);
      } else {
        console.log('Cloudinary not configured, saving image locally...');
        const filename = req.files.profile_image[0].filename;
        profile_image = `${process.env.CLIENT_URL?.replace('3000', '5000') || 'http://localhost:5000'}/uploads/${filename}`;
        console.log('Profile image saved locally:', profile_image);
      }
    } else if (req.file && req.file.fieldname === 'profile_image') {
      if (isCloudinaryConfigured) {
        const result = await cloudinary.uploader.upload(req.file.path);
        profile_image = result.secure_url;
      } else {
        const filename = req.file.filename;
        profile_image = `${process.env.CLIENT_URL?.replace('3000', '5000') || 'http://localhost:5000'}/uploads/${filename}`;
      }
    }

    // Handle resume PDF upload — prefer Cloudinary persistent storage; otherwise use ACTUAL backend host (never CLIENT_URL!)
    if (req.files && req.files.resume_file) {
      const uploadedResume = req.files.resume_file[0];
      if (isCloudinaryConfigured) {
        try {
          const result = await cloudinary.uploader.upload(uploadedResume.path, {
            folder: 'firomsa-portfolio/resume',
            resource_type: 'raw',
            use_filename: true,
            unique_filename: true,
          });
          resume_file = result.secure_url;
          safeUnlink(uploadedResume.path);
        } catch (cloudErr) {
          console.warn('Cloudinary resume upload failed, falling back to backend /uploads:', cloudErr.message);
          const backendBase = `${req.protocol}://${req.get('host')}`;
          resume_file = `${backendBase}/uploads/${uploadedResume.filename}`;
        }
      } else {
        const backendBase = `${req.protocol}://${req.get('host')}`;
        resume_file = `${backendBase}/uploads/${uploadedResume.filename}`;
      }
    }

    // Use resume_link (including explicit empty string "" to clear) when no new file is uploaded
    if (resume_link !== undefined && !req.files?.resume_file) {
      resume_file = String(resume_link).trim() || null;
    }

    console.log('Updating database...');
    if (existing.length === 0) {
      await db.query(
        'INSERT INTO profile (name, title, bio, profile_image, resume_link) VALUES (?, ?, ?, ?, ?)',
        [name, title, bio, profile_image, resume_file]
      );
    } else {
      await db.query(
        'UPDATE profile SET name = ?, title = ?, bio = ?, profile_image = ?, resume_link = ? WHERE id = ?',
        [name, title, bio, profile_image, resume_file, existing[0].id]
      );
    }

    console.log('Profile updated successfully');
    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error updating profile:', error);
    next(error);
  }
};

/**
 * Dedicated upload handler for the About Me profile image.
 * Strictly leaves `profile_image` (Homepage Hero) untouched.
 * Validates type (JPG/JPEG/PNG/WEBP) and size (<= 5 MB), uploads to Cloudinary when configured.
 */
exports.updateAboutImage = async (req, res, next) => {
  const uploadedFile = req.file;
  try {
    if (!uploadedFile) {
      return res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
    }

    const ext = path.extname(uploadedFile.originalname || '').toLowerCase();
    const mime = String(uploadedFile.mimetype || '').toLowerCase();

    if (!ALLOWED_ABOUT_EXT.has(ext) || !ALLOWED_ABOUT_MIME.has(mime)) {
      safeUnlink(uploadedFile.path);
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Only JPG, JPEG, PNG, and WEBP images are allowed.',
      });
    }

    if (uploadedFile.size > MAX_ABOUT_SIZE_BYTES) {
      safeUnlink(uploadedFile.path);
      return res.status(400).json({
        success: false,
        message: 'Image exceeds the 5 MB maximum file size limit.',
      });
    }

    let imageUrl;
    if (isCloudinaryReady()) {
      const result = await cloudinary.uploader.upload(uploadedFile.path, {
        folder: 'firomsa-portfolio/about',
        resource_type: 'image',
      });
      imageUrl = result.secure_url;
      // Remove temporary local file immediately after persistent cloud upload
      safeUnlink(uploadedFile.path);
    } else if (process.env.NODE_ENV === 'production') {
      safeUnlink(uploadedFile.path);
      return res.status(503).json({
        success: false,
        message: 'Persistent cloud storage (Cloudinary) is not configured on the server.',
      });
    } else {
      const base = process.env.CLIENT_URL?.replace('3000', '5000') || 'http://localhost:5000';
      imageUrl = `${base}/uploads/${uploadedFile.filename}`;
    }

    const persist = async () => {
      const [existing] = await db.query('SELECT id FROM profile LIMIT 1');
      if (existing.length === 0) {
        await db.query(
          'INSERT INTO profile (name, title, about_image) VALUES (?, ?, ?)',
          ['Firomsa Abdi', 'Full Stack Developer & Software Engineer', imageUrl]
        );
      } else {
        await db.query('UPDATE profile SET about_image = ? WHERE id = ?', [imageUrl, existing[0].id]);
      }
    };

    try {
      await persist();
    } catch (dbErr) {
      if (dbErr.code === 'ER_BAD_FIELD_ERROR' || dbErr.code === 'ER_NO_SUCH_TABLE') {
        await ensureUpgradeSchema();
        await persist();
      } else {
        throw dbErr;
      }
    }

    res.json({
      success: true,
      message: 'About Me image updated successfully.',
      about_image: imageUrl,
    });
  } catch (error) {
    if (uploadedFile && isCloudinaryReady()) safeUnlink(uploadedFile.path);
    next(error);
  }
};

exports.removeAboutImage = async (req, res, next) => {
  try {
    const clear = async () => {
      const [existing] = await db.query('SELECT id FROM profile LIMIT 1');
      if (existing.length > 0) {
        await db.query('UPDATE profile SET about_image = NULL WHERE id = ?', [existing[0].id]);
      }
    };

    try {
      await clear();
    } catch (dbErr) {
      if (dbErr.code === 'ER_BAD_FIELD_ERROR') {
        await ensureUpgradeSchema();
        await clear();
      } else {
        throw dbErr;
      }
    }

    res.json({ success: true, message: 'Custom About Me image removed. Falling back to default profile image.' });
  } catch (error) {
    next(error);
  }
};
