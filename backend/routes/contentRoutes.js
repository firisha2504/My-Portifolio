const express = require('express');
const c = require('../controllers/contentController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Design gallery
router.get('/designs', c.getDesigns);
router.get('/designs/all', protect, authorize('admin'), c.getAllDesigns);
router.post('/designs', protect, authorize('admin'), upload.single('image'), c.createDesign);
router.put('/designs/:id', protect, authorize('admin'), upload.single('image'), c.updateDesign);
router.delete('/designs/:id', protect, authorize('admin'), c.deleteDesign);

// Services
router.get('/services', c.getServices);
router.get('/services/all', protect, authorize('admin'), c.getAllServices);
router.post('/services', protect, authorize('admin'), c.createService);
router.put('/services/:id', protect, authorize('admin'), c.updateService);
router.delete('/services/:id', protect, authorize('admin'), c.deleteService);

// Timeline (education, experience, freelance, certifications, achievements)
router.get('/timeline', c.getTimeline);
router.get('/timeline/all', protect, authorize('admin'), c.getAllTimeline);
router.post('/timeline', protect, authorize('admin'), c.createTimeline);
router.put('/timeline/:id', protect, authorize('admin'), c.updateTimeline);
router.delete('/timeline/:id', protect, authorize('admin'), c.deleteTimeline);

// Testimonials
router.get('/testimonials', c.getTestimonials);
router.get('/testimonials/all', protect, authorize('admin'), c.getAllTestimonials);
router.post('/testimonials', protect, authorize('admin'), c.createTestimonial);
router.put('/testimonials/:id', protect, authorize('admin'), c.updateTestimonial);
router.delete('/testimonials/:id', protect, authorize('admin'), c.deleteTestimonial);

// Site settings (availability, social links, SEO defaults)
router.get('/settings', c.getSiteSettings);
router.put('/settings', protect, authorize('admin'), c.updateSiteSettings);

module.exports = router;
