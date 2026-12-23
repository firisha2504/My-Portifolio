const express = require('express');
const { login, register, updateProfile, getProfile, forgotPassword, resetPassword } = require('../controllers/authController');
const { authLimiter } = require('../middleware/security');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

router.post('/login', authLimiter, login);
// Public registration disabled — only existing admins may create admin accounts
router.post('/register', protect, authorize('admin'), authLimiter, register);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
