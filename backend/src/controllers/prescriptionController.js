const service = require('../services/prescriptionService');
const { createDownloadUrl } = require('../utils/s3Storage');
const asyncHandler = require('../utils/asyncHandler');

exports.create = asyncHandler(async (req, res) => res.status(201).json(await service.create(req.body, req.user, req.correlationId)));
exports.update = asyncHandler(async (req, res) => res.json(await service.update(req.params.id, req.body, req.user)));
exports.get = asyncHandler(async (req, res) => res.json(await service.get(req.params.id, req.user)));
exports.history = asyncHandler(async (req, res) => res.json(await service.history(req.user, req.query.patientId)));
exports.pdf = asyncHandler(async (req, res) => {
  const row = await service.get(req.params.id, req.user);
  res.json({ pdfDownloadUrl: await createDownloadUrl(row.pdfS3Key), expiresInSeconds: 300 });
});
