const { body } = require('express-validator');

exports.register = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 12 }).withMessage('Password must be at least 12 characters'),
  body('phone').optional().matches(/^\+[1-9]\d{7,14}$/),
  body('firstName').isLength({ min: 1, max: 100 }).trim().escape(),
  body('lastName').isLength({ min: 1, max: 100 }).trim().escape(),
  body('dateOfBirth').optional().isISO8601(),
  body('gender').optional().isLength({ max: 30 }).trim().escape()
];

exports.login = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
];

exports.refresh = [body('refreshToken').optional().isString()];
exports.forgotPassword = [body('email').isEmail().normalizeEmail()];
exports.resetPassword = [
  body('userId').isUUID(),
  body('newPassword').isLength({ min: 12 })
];
