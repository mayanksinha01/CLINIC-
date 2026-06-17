const { getRedisClient } = require('../config/redis');

async function getJson(key) {
  const redis = getRedisClient();
  if (!redis.isOpen) return null;
  const value = await redis.get(key);
  return value ? JSON.parse(value) : null;
}

async function setJson(key, value, ttlSeconds = 300) {
  const redis = getRedisClient();
  if (!redis.isOpen) return;
  await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
}

async function delKeys(keys) {
  const redis = getRedisClient();
  if (!redis.isOpen || !keys.length) return;
  await redis.del(keys);
}

async function acquireLock(key, ttlMs = 10000) {
  const redis = getRedisClient();
  if (!redis.isOpen) return false;
  const token = `${Date.now()}-${Math.random()}`;
  const result = await redis.set(key, token, { NX: true, PX: ttlMs });
  return result === 'OK' ? token : false;
}

async function releaseLock(key, token) {
  const redis = getRedisClient();
  if (!redis.isOpen) return;
  const current = await redis.get(key);
  if (current === token) await redis.del(key);
}

module.exports = { getJson, setJson, delKeys, acquireLock, releaseLock };
