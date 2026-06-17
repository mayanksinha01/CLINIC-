const service = require('../services/notificationService');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => res.json(await service.list(req.user)));
