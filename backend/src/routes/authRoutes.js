const express = require('express');
const controller = require('../controllers/authController');
const validators = require('../validators/authValidators');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/register', validators.register, validate, controller.register);
router.post('/login', validators.login, validate, controller.login);
router.post('/refresh', validators.refresh, validate, controller.refresh);
router.post('/logout', controller.logout);
router.post('/forgot-password', validators.forgotPassword, validate, controller.forgotPassword);
router.post('/reset-password', validators.resetPassword, validate, controller.resetPassword);

module.exports = router;
