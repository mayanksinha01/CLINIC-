const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');

exports.me = asyncHandler(async (req, res) => res.json(await userService.me(req.user)));
exports.updatePatientProfile = asyncHandler(async (req, res) => res.json(await userService.updatePatientProfile(req.user, req.body)));
exports.searchDoctors = asyncHandler(async (req, res) => res.json(await userService.searchDoctors(req.query)));
exports.createDoctor = asyncHandler(async (req, res) => {
  const row = await userService.createDoctor(req.body);
  res.status(201).json({ userId: row.id, doctorId: row.doctor.id, status: row.doctor.status });
});
exports.updateDoctor = asyncHandler(async (req, res) => res.json(await userService.updateDoctor(req.params.id, req.body)));
exports.deactivateDoctor = asyncHandler(async (req, res) => {
  await userService.deactivateDoctor(req.params.id);
  res.status(204).send();
});
