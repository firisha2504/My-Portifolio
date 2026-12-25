const express = require('express');
const t = require('../controllers/testimonialController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { testimonialSubmitLimiter, testimonialReactionLimiter } = require('../middleware/security');

// Public router mounted at /api/testimonials
const publicRouter = express.Router();
publicRouter.get('/', t.getPublicTestimonials);
publicRouter.post('/', testimonialSubmitLimiter, upload.single('photo'), t.submitClientTestimonial);
publicRouter.post('/:id/reactions', testimonialReactionLimiter, t.toggleReaction);
publicRouter.delete('/:id/reactions', testimonialReactionLimiter, t.removeReaction);

// Admin router mounted at /api/admin/testimonials
const adminRouter = express.Router();
adminRouter.use(protect, authorize('admin'));
adminRouter.get('/', t.adminListTestimonials);
adminRouter.post('/', upload.single('photo'), t.adminCreateTestimonial);
adminRouter.get('/:id', t.adminGetTestimonial);
adminRouter.put('/:id', upload.single('photo'), t.adminUpdateTestimonial);
adminRouter.patch('/:id/status', t.adminUpdateStatus);
adminRouter.patch('/:id/featured', t.adminUpdateFeatured);
adminRouter.delete('/:id', t.adminDeleteTestimonial);

module.exports = {
  publicRouter,
  adminRouter,
};
