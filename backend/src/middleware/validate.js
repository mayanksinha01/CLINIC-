const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

module.exports = function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((error) => ({
    field: error.path,
    reason: error.msg
  }));

  return next(new AppError('Invalid request', 422, 'VALIDATION_ERROR', details));
};
