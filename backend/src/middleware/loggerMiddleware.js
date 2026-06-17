const { v4: uuid } = require('uuid');
const logger = require('../utils/logger');

module.exports = function loggerMiddleware(req, res, next) {
  req.correlationId = req.headers['x-correlation-id'] || uuid();
  res.setHeader('x-correlation-id', req.correlationId);

  const startedAt = Date.now();
  res.on('finish', () => {
    logger.info('http_request', {
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
      userId: req.user?.id,
      correlationId: req.correlationId
    });
  });
  next();
};
