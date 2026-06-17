const express = require('express');
const controller = require('../controllers/medicalRecordController');
const validators = require('../validators/domainValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);
router.post('/medical-records/upload-intent', validators.uploadIntent, validate, controller.uploadIntent);
router.get('/medical-records', validators.patientIdQuery, validate, controller.history);
router.get('/medical-records/:id/download', validators.uuidParam, validate, controller.download);
router.delete('/medical-records/:id', validators.uuidParam, validate, controller.delete);

module.exports = router;
