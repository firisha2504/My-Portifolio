const { body, validationResult } = require('express-validator');

exports.validateProject = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('tech_stack').optional().trim(),
  body('github_link').optional({ checkFalsy: true }).custom((value) => {
    if (!value || value === '') return true;
    try {
      new URL(value);
      return true;
    } catch {
      throw new Error('Invalid GitHub URL');
    }
  }),
  body('live_link').optional({ checkFalsy: true }).custom((value) => {
    if (!value || value === '') return true;
    try {
      new URL(value);
      return true;
    } catch {
      throw new Error('Invalid live link URL');
    }
  }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('Validation errors:', errors.array());
      return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
    }
    next();
  }
];

exports.validateContact = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 120 })
    .withMessage('Name must be 120 characters or fewer'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('A valid email address is required')
    .isLength({ max: 255 })
    .withMessage('Email address is too long')
    .normalizeEmail(),
  body('subject')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Subject must be 200 characters or fewer'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required')
    .isLength({ min: 10, max: 5000 })
    .withMessage('Message must be between 10 and 5000 characters'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }
    next();
  },
];

exports.validateProfile = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('bio').optional().trim(),
  body('resume_link').optional().trim(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('Validation errors:', errors.array());
      return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
    }
    next();
  }
];

exports.validateSkill = [
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('skill_name').trim().notEmpty().withMessage('Skill name is required'),
  body('category_icon').optional().trim(),
  body('display_order').optional().isInt({ min: 0 }).withMessage('Display order must be a positive number'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('Validation errors:', errors.array());
      return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
    }
    next();
  }
];
