const express = require('express');
const controller = require('../controllers/prescriptionController');
const validators = require('../validators/domainValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');

const router = express.Router();
router.use(authenticate);
router.post('/prescriptions', authorize(ROLES.DOCTOR), validators.prescription, validate, controller.create);
router.get('/prescriptions', validators.patientIdQuery, validate, controller.history);
router.get('/prescriptions/:id', validators.uuidParam, validate, controller.get);
router.patch('/prescriptions/:id', authorize(ROLES.DOCTOR), validators.uuidParam, validate, controller.update);
router.get('/prescriptions/:id/pdf', validators.uuidParam, validate, controller.pdf);

module.exports = router;
