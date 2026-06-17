const prisma = require('../config/database');
const logger = require('../utils/logger');

class NotificationService {
  async queue(userId, type, channel, payload) {
    return prisma.notification.create({
      data: { userId, type, channel, payload, status: 'QUEUED' }
    });
  }

  async handleEvent(event) {
    const payload = event.payload || {};
    const userId = payload.userId || payload.patientUserId;
    if (!userId) {
      logger.info('Notification skipped: no user id', { eventType: event.eventType });
      return;
    }
    await this.queue(userId, event.eventType, 'EMAIL', payload);
    await this.queue(userId, event.eventType, 'PUSH', payload);
  }

  async sendDue() {
    const notifications = await prisma.notification.findMany({ where: { status: { in: ['QUEUED', 'RETRYING'] } }, take: 100 });
    for (const notification of notifications) {
      logger.info('Sending notification', { id: notification.id, channel: notification.channel, type: notification.type });
      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: 'SENT', sentAt: new Date(), providerMessageId: `local-${notification.id}` }
      });
    }
    return notifications.length;
  }

  list(user) {
    return prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } });
  }
}

module.exports = new NotificationService();
