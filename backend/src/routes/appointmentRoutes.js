const express = require('express');
const controller = require('../controllers/appointmentController');
const validators = require('../validators/appointmentValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');

const router = express.Router();
router.use(authenticate);

router.post('/', authorize(ROLES.PATIENT, ROLES.SUPERVISOR), validators.create, validate, controller.create);
router.get('/', controller.list);
router.get('/:id', validators.id, validate, controller.get);
router.patch('/:id', validators.update, validate, controller.update);
router.patch('/:id/cancel', validators.cancel, validate, controller.cancel);
router.patch('/:id/complete', authorize(ROLES.DOCTOR, ROLES.SUPERVISOR), validators.id, validate, controller.complete);

module.exports = router;
