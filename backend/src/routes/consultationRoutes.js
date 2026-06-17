const express = require('express');
const controller = require('../controllers/consultationController');
const validators = require('../validators/domainValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');

const router = express.Router();
router.use(authenticate);
router.post('/consultations', authorize(ROLES.DOCTOR, ROLES.SUPERVISOR), validators.consultation, validate, controller.create);
router.get('/consultations', validators.patientIdQuery, validate, controller.history);
router.get('/consultations/:id', validators.uuidParam, validate, controller.get);
router.patch('/consultations/:id', authorize(ROLES.DOCTOR), validators.uuidParam, validate, controller.update);

module.exports = router;
