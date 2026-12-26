const express = require('express');
const {
  createContact,
  getContacts,
  updateContactStatus,
  markAsRead,
  retryNotification,
  deleteContact,
  replyToContact,
} = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/auth');
const { validateContact } = require('../middleware/validation');
const { contactLimiter } = require('../middleware/security');
const router = express.Router();

// Public contact submission (rate limited + validated + honeypot protected)
router.post('/', contactLimiter, validateContact, createContact);

// Admin-only message management
router.get('/', protect, authorize('admin'), getContacts);
router.patch('/:id/status', protect, authorize('admin'), updateContactStatus);
router.put('/:id/read', protect, authorize('admin'), markAsRead);
router.post('/:id/retry-notification', protect, authorize('admin'), retryNotification);
router.post('/:id/reply', protect, authorize('admin'), replyToContact);
router.delete('/:id', protect, authorize('admin'), deleteContact);

module.exports = router;
