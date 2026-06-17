const express = require('express');
const controller = require('../controllers/reschedulerController');
const validators = require('../validators/domainValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');

const router = express.Router();
router.use(authenticate);
router.post('/rescheduler/preview', authorize(ROLES.SUPERVISOR), validators.reschedulerPreview, validate, controller.preview);
router.post('/rescheduler/execute', authorize(ROLES.SUPERVISOR), validators.reschedulerExecute, validate, controller.execute);
router.post('/rescheduler/:id/response', validators.reschedulerResponse, validate, controller.respond);

module.exports = router;
