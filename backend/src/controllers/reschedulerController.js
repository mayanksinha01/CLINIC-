const service = require('../services/reschedulerService');
const asyncHandler = require('../utils/asyncHandler');

exports.preview = asyncHandler(async (req, res) => res.json(await service.preview(req.body, req.user)));
exports.execute = asyncHandler(async (req, res) => res.status(202).json(await service.execute(req.body.planId, req.user, req.correlationId)));
exports.respond = asyncHandler(async (req, res) => res.json(await service.respond(req.params.id, req.body.accepted, req.user)));
