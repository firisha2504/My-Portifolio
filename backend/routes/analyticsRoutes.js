const express = require('express');
const { trackEvent, getSummary } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/track', trackEvent);
router.get('/summary', protect, authorize('admin'), getSummary);

module.exports = router;
