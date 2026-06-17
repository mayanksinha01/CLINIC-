const logger = require('../utils/logger');

module.exports = function errorMiddleware(error, req, res, next) {
  const statusCode = error.statusCode || 500;
  const code = error.code || 'INTERNAL_ERROR';

  if (statusCode >= 500) {
    logger.error('Unhandled error', {
      message: error.message,
      stack: error.stack,
      correlationId: req.correlationId
    });
  }

  res.status(statusCode).json({
    error: {
      code,
      message: statusCode >= 500 ? 'Internal server error' : error.message,
      details: error.details
    },
    correlationId: req.correlationId
  });
};
