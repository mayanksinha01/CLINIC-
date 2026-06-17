const env = require('../config/env');
const { getRabbitChannel } = require('../config/rabbitmq');
const logger = require('../utils/logger');
const notificationService = require('../services/notificationService');
const auditService = require('../services/auditService');
const reschedulerService = require('../services/reschedulerService');
const EVENTS = require('../constants/events');

async function startConsumers() {
  const channel = await getRabbitChannel();
  const queue = 'smart_clinic.backend';
  await channel.assertQueue(queue, { durable: true });
  await channel.bindQueue(queue, env.rabbitmqExchange, '#');

  channel.consume(queue, async (message) => {
    if (!message) return;
    try {
      const event = JSON.parse(message.content.toString());
      await auditService.recordEvent(event);

      if ([EVENTS.APPOINTMENT_BOOKED, EVENTS.APPOINTMENT_CANCELLED, EVENTS.APPOINTMENT_RESCHEDULED, EVENTS.PRESCRIPTION_CREATED, EVENTS.DOCUMENT_UPLOADED].includes(event.eventType)) {
        await notificationService.handleEvent(event);
      }

      if (event.eventType === EVENTS.DOCTOR_UNAVAILABLE) {
        await reschedulerService.handleDoctorUnavailable(event);
      }

      channel.ack(message);
    } catch (error) {
      logger.error('Consumer failed', { error: error.message });
      channel.nack(message, false, false);
    }
  });
}

module.exports = { startConsumers };
