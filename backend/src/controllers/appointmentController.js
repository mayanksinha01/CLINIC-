const appointmentService = require('../services/appointmentService');
const asyncHandler = require('../utils/asyncHandler');

exports.create = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.create({ ...req.body, idempotencyKey: req.headers['idempotency-key'] }, req.user, req.correlationId);
  res.status(201).json(appointment);
});

exports.list = asyncHandler(async (req, res) => {
  res.json(await appointmentService.list(req.user));
});

exports.get = asyncHandler(async (req, res) => {
  res.json(await appointmentService.get(req.params.id, req.user));
});

exports.update = asyncHandler(async (req, res) => {
  res.json(await appointmentService.update(req.params.id, req.body, req.user));
});

exports.cancel = asyncHandler(async (req, res) => {
  res.json(await appointmentService.cancel(req.params.id, req.body.reason, req.user, req.correlationId));
});

exports.complete = asyncHandler(async (req, res) => {
  res.json(await appointmentService.complete(req.params.id, req.user, req.correlationId));
});
