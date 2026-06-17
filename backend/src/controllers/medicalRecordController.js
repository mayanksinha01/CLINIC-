const service = require('../services/medicalRecordService');
const asyncHandler = require('../utils/asyncHandler');

exports.uploadIntent = asyncHandler(async (req, res) => res.status(201).json(await service.uploadIntent(req.body, req.user, req.correlationId)));
exports.history = asyncHandler(async (req, res) => res.json(await service.history(req.user, req.query.patientId)));
exports.download = asyncHandler(async (req, res) => res.json(await service.download(req.params.id, req.user)));
exports.delete = asyncHandler(async (req, res) => {
  await service.remove(req.params.id, req.user);
  res.status(204).send();
});
