const service = require('../services/consultationService');
const asyncHandler = require('../utils/asyncHandler');

exports.create = asyncHandler(async (req, res) => res.status(201).json(await service.create(req.body, req.user, req.correlationId)));
exports.get = asyncHandler(async (req, res) => res.json(await service.get(req.params.id, req.user)));
exports.history = asyncHandler(async (req, res) => res.json(await service.history(req.user, req.query.patientId)));
exports.update = asyncHandler(async (req, res) => res.json(await service.update(req.params.id, req.body, req.user)));
