const express = require('express');
const jwt = require('jsonwebtoken');
const github = require('../controllers/githubController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Optional JWT decode so admins may pass ?all=1 or ?refresh=1 safely
const optionalAuth = (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    } catch (_) {}
  }
  next();
};

// Public endpoints
router.get('/repos', optionalAuth, github.getRepos);
router.get('/profile', optionalAuth, github.getProfile);
router.get('/contributions', optionalAuth, github.getContributions);

// Admin-only management endpoints
router.get('/admin/overview', protect, authorize('admin'), github.getAdminOverview);
router.put('/admin/settings', protect, authorize('admin'), github.updateSettings);
router.post('/admin/sync', protect, authorize('admin'), github.syncNow);
router.put(
  '/admin/repos/:repoName',
  protect,
  authorize('admin'),
  upload.single('cover_image'),
  github.updateRepoOverride
);
router.delete(
  '/admin/repos/:repoName/override',
  protect,
  authorize('admin'),
  github.resetRepoOverride
);

module.exports = router;
