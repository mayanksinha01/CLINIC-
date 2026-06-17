const { body, param, query } = require('express-validator');

exports.uuidParam = [param('id').isUUID()];

exports.createDoctor = [
  body('email').isEmail().normalizeEmail(),
  body('password').optional().isLength({ min: 12 }),
  body('firstName').isLength({ min: 1, max: 100 }).trim().escape(),
  body('lastName').isLength({ min: 1, max: 100 }).trim().escape(),
  body('specialization').isLength({ min: 1, max: 120 }).trim().escape(),
  body('licenseNumber').isLength({ min: 1, max: 80 }).trim().escape(),
  body('consultationDurationMinutes').optional().isInt({ min: 5, max: 240 })
];

exports.updateDoctor = [
  param('id').isUUID(),
  body('firstName').optional().isLength({ min: 1, max: 100 }).trim().escape(),
  body('lastName').optional().isLength({ min: 1, max: 100 }).trim().escape(),
  body('specialization').optional().isLength({ min: 1, max: 120 }).trim().escape(),
  body('status').optional().isIn(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'SUSPENDED'])
];

exports.consultation = [
  body('appointmentId').isUUID(),
  body('notes').isLength({ min: 1, max: 20000 }).trim(),
  body('diagnosis').isLength({ min: 1, max: 5000 }).trim(),
  body('treatmentNotes').optional().isLength({ max: 10000 }).trim(),
  body('status').optional().isIn(['OPEN', 'COMPLETED'])
];

exports.prescription = [
  body('consultationId').isUUID(),
  body('medications').isArray({ min: 1 }),
  body('medications.*.name').isLength({ min: 1, max: 120 }).trim().escape(),
  body('medications.*.dosage').isLength({ min: 1, max: 80 }).trim().escape(),
  body('medications.*.frequency').isLength({ min: 1, max: 120 }).trim().escape(),
  body('medications.*.durationDays').optional().isInt({ min: 1, max: 3650 }),
  body('instructions').optional().isLength({ max: 5000 }).trim()
];

exports.uploadIntent = [
  body('patientId').optional().isUUID(),
  body('recordType').isIn(['REPORT', 'SCAN', 'PRESCRIPTION', 'HISTORY', 'LAB_RESULT']),
  body('title').isLength({ min: 1, max: 255 }).trim().escape(),
  body('fileName').isLength({ min: 1, max: 255 }).trim(),
  body('contentType').isIn(['application/pdf', 'image/jpeg', 'image/png']),
  body('sizeBytes').isInt({ min: 1, max: 26214400 })
];

exports.reschedulerPreview = [
  body('doctorId').isUUID(),
  body('affectedStartTime').isISO8601(),
  body('affectedEndTime').isISO8601(),
  body('preferredStartTime').optional().isISO8601(),
  body('sameDoctorOnly').optional().isBoolean(),
  body('reason').isLength({ min: 1, max: 1000 }).trim().escape()
];

exports.reschedulerExecute = [body('planId').isUUID()];
exports.reschedulerResponse = [param('id').isUUID(), body('accepted').isBoolean()];
exports.patientIdQuery = [query('patientId').optional().isUUID()];
