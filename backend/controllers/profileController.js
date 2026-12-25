const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const ensureUpgradeSchema = require('../config/ensureSchema');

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
