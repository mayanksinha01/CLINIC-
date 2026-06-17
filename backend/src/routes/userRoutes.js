const express = require('express');
const controller = require('../controllers/userController');
const validators = require('../validators/domainValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');

const router = express.Router();

router.get('/doctors', controller.searchDoctors);
router.use(authenticate);
router.get('/users/me', controller.me);
router.patch('/patients/me', authorize(ROLES.PATIENT), controller.updatePatientProfile);
router.post('/admin/doctors', authorize(ROLES.SUPERVISOR), validators.createDoctor, validate, controller.createDoctor);
router.patch('/admin/doctors/:id', authorize(ROLES.SUPERVISOR), validators.updateDoctor, validate, controller.updateDoctor);
router.delete('/admin/doctors/:id', authorize(ROLES.SUPERVISOR), validators.uuidParam, validate, controller.deactivateDoctor);

module.exports = router;
