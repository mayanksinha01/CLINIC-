const notificationService = require('../services/notificationService');
const logger = require('../utils/logger');

function startNotificationJob() {
  const interval = setInterval(async () => {
    try {
      const sent = await notificationService.sendDue();
      if (sent) logger.info('Notification job completed', { sent });
    } catch (error) {
      logger.error('Notification job failed', { error: error.message });
    }
  }, 30000);
  interval.unref();
}

module.exports = { startNotificationJob };
