const express = require('express');
const multer = require('multer');
const {
  getProfile,
  getResumeMeta,
  downloadResume,
  updateProfile,
  updateAboutImage,
  removeAboutImage,
} = require('../controllers/profileController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateProfile } = require('../middleware/validation');

const router = express.Router();

// Dedicated 5 MB JPG/JPEG/PNG/WEBP uploader for About Me image
const aboutImageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, 'uploads/'),
  filename: (_req, file, cb) => cb(null, `about-${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`),
});
const aboutImageUpload = multer({
  storage: aboutImageStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const okMime = /^image\/(jpeg|jpg|png|webp)$/i.test(file.mimetype || '');
    const okExt = /\.(jpe?g|png|webp)$/i.test(file.originalname || '');
    if (okMime && okExt) return cb(null, true);
    const err = new Error('Only JPG, JPEG, PNG, and WEBP images up to 5 MB are allowed.');
    err.statusCode = 400;
    cb(err);
  },
});

const handleAboutUpload = (req, res, next) => {
  aboutImageUpload.single('about_image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'Image exceeds the 5 MB maximum file size limit.' });
    }
    return res.status(err.statusCode || 400).json({ success: false, message: err.message || 'Invalid image upload.' });
  });
};

router.get('/', getProfile);
router.get('/resume-meta', getResumeMeta);
router.get('/resume-download', downloadResume);
router.put(
  '/',
  protect,
  authorize('admin'),
  upload.fields([
    { name: 'profile_image', maxCount: 1 },
    { name: 'resume_file', maxCount: 1 },
  ]),
  validateProfile,
  updateProfile
);

// Independent About Me image endpoints (protected admin only)
router.put('/about-image', protect, authorize('admin'), handleAboutUpload, updateAboutImage);
router.delete('/about-image', protect, authorize('admin'), removeAboutImage);

module.exports = router;
