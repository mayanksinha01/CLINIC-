const { body, param, query } = require('express-validator');

exports.list = [
  param('doctorId').isUUID(),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601()
];

exports.create = [
  body('doctorId').optional().isUUID(),
  body('startTime').isISO8601(),
  body('endTime').isISO8601(),
  body('type').optional().isIn(['AVAILABLE', 'BLOCKED', 'LEAVE', 'EMERGENCY']),
  body('reason').optional().isLength({ max: 1000 }).trim().escape()
];

exports.unavailable = [
  body('doctorId').optional().isUUID(),
  body('startTime').isISO8601(),
  body('endTime').isISO8601(),
  body('type').isIn(['BLOCKED', 'LEAVE', 'EMERGENCY']),
  body('reason').isLength({ min: 1, max: 1000 }).trim().escape()
];

exports.update = [
  param('id').isUUID(),
  body('startTime').optional().isISO8601(),
  body('endTime').optional().isISO8601(),
  body('type').optional().isIn(['AVAILABLE', 'BLOCKED', 'LEAVE', 'EMERGENCY']),
  body('reason').optional().isLength({ max: 1000 }).trim().escape()
];

exports.id = [param('id').isUUID()];
