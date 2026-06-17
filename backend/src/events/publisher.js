const env = require('../config/env');
const { getRabbitChannel } = require('../config/rabbitmq');
const logger = require('../utils/logger');

async function publishEvent(eventType, payload, options = {}) {
  const event = {
    eventId: options.eventId || require('uuid').v4(),
    eventType,
    version: 1,
    occurredAt: new Date().toISOString(),
    correlationId: options.correlationId,
    actorUserId: options.actorUserId,
    payload
  };

  try {
    const channel = await getRabbitChannel();
    channel.publish(env.rabbitmqExchange, eventType, Buffer.from(JSON.stringify(event)), {
      persistent: true,
      contentType: 'application/json'
    });
  } catch (error) {
    logger.error('Failed to publish event', { eventType, error: error.message });
  }
}

module.exports = { publishEvent };
