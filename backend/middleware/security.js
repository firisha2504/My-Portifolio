const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Security headers
exports.securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
});

// Rate limiting for auth routes
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for contact form
exports.contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 submissions per hour per IP
  message: { success: false, message: 'Too many contact submissions. Please wait a bit before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API rate limiter
exports.apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please try again later',
});

// Rate limiting for public testimonial submissions
exports.testimonialSubmitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: { success: false, message: 'Too many review submissions. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for public testimonial reactions
exports.testimonialReactionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 80,
  message: { success: false, message: 'Too many reaction requests. Please slow down and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for public project reactions
exports.projectReactionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 80,
  message: { success: false, message: 'Too many reaction requests. Please slow down and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});
