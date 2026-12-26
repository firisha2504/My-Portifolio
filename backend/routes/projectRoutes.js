const express = require('express');
const jwt = require('jsonwebtoken');
const {
  getProjects,
  getProject,
  getProjectReactions,
  toggleProjectReaction,
  removeProjectReaction,
  createProject,
  updateProject,
  deleteProject
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateProject } = require('../middleware/validation');
const { projectReactionLimiter } = require('../middleware/security');
const router = express.Router();

// Optional JWT decode so admins requesting ?all=1 see unpublished drafts
const optionalAuth = (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    } catch (_) {}
  }
  next();
};

router.get('/', optionalAuth, getProjects);
router.get('/:id/reactions', getProjectReactions);
router.post('/:id/reactions', projectReactionLimiter, toggleProjectReaction);
router.delete('/:id/reactions', projectReactionLimiter, removeProjectReaction);
router.get('/:id', getProject);
router.post('/', protect, authorize('admin'), upload.single('image'), validateProject, createProject);
router.put('/:id', protect, authorize('admin'), upload.single('image'), validateProject, updateProject);
router.delete('/:id', protect, authorize('admin'), deleteProject);

module.exports = router;
