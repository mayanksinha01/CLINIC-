const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

exports.register = asyncHandler(async (req, res) => {
  res.status(201).json(await authService.register(req.body));
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  });
  res.json(result);
});

exports.refresh = asyncHandler(async (req, res) => {
  const token = req.body.refreshToken || req.cookies.refreshToken;
  res.json(await authService.refresh(token));
});

exports.logout = asyncHandler(async (req, res) => {
  const token = req.body.refreshToken || req.cookies.refreshToken;
  await authService.logout(token);
  res.clearCookie('refreshToken');
  res.status(204).send();
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  res.status(202).json(await authService.forgotPassword(req.body.email));
});

exports.resetPassword = asyncHandler(async (req, res) => {
  res.json(await authService.resetPassword(req.body));
});
