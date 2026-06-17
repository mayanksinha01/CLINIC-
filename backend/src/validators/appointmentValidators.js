const { body, param } = require('express-validator');

exports.create = [
  body('doctorId').isUUID(),
  body('patientId').optional().isUUID(),
  body('startTime').isISO8601(),
  body('reason').optional().isLength({ max: 1000 }).trim().escape()
];

exports.update = [
  param('id').isUUID(),
  body('doctorId').optional().isUUID(),
  body('startTime').optional().isISO8601(),
  body('reason').optional().isLength({ max: 1000 }).trim().escape(),
  body('status').optional().isIn(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'])
];

exports.id = [param('id').isUUID()];
exports.cancel = [param('id').isUUID(), body('reason').optional().isLength({ max: 1000 }).trim().escape()];
