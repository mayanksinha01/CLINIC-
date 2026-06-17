const express = require('express');
const controller = require('../controllers/notificationController');
const authenticate = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticate);
router.get('/notifications', controller.list);

module.exports = router;
