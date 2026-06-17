const express = require('express');
const controller = require('../controllers/availabilityController');
const validators = require('../validators/availabilityValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');

const router = express.Router();

router.get('/doctors/:doctorId/availability', validators.list, validate, controller.list);
router.use(authenticate);
router.post('/availability', authorize(ROLES.DOCTOR, ROLES.SUPERVISOR), validators.create, validate, controller.create);
router.post('/availability/unavailable', authorize(ROLES.DOCTOR, ROLES.SUPERVISOR), validators.unavailable, validate, controller.unavailable);
router.patch('/availability/:id', authorize(ROLES.DOCTOR, ROLES.SUPERVISOR), validators.update, validate, controller.update);
router.delete('/availability/:id', authorize(ROLES.DOCTOR, ROLES.SUPERVISOR), validators.id, validate, controller.delete);

module.exports = router;
