const { createClient } = require('redis');
const env = require('./env');
const logger = require('../utils/logger');

let client;

function getRedisClient() {
  if (!client) {
    client = createClient({ url: env.redisUrl });
    client.on('error', (error) => logger.error('Redis error', { error: error.message }));
  }
  return client;
}

async function connectRedis() {
  const redis = getRedisClient();
  if (!redis.isOpen) {
    await redis.connect();
    logger.info('Redis connected');
  }
  return redis;
}

module.exports = { getRedisClient, connectRedis };
