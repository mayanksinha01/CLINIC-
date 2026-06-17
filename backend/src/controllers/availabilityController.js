const availabilityService = require('../services/availabilityService');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  res.json(await availabilityService.list(req.params.doctorId, req.query.from, req.query.to));
});

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json(await availabilityService.create(req.body, req.user));
});

exports.unavailable = asyncHandler(async (req, res) => {
  res.status(202).json(await availabilityService.markUnavailable(req.body, req.user, req.correlationId));
});

exports.update = asyncHandler(async (req, res) => {
  res.json(await availabilityService.update(req.params.id, req.body, req.user));
});

exports.delete = asyncHandler(async (req, res) => {
  await availabilityService.delete(req.params.id, req.user);
  res.status(204).send();
});
