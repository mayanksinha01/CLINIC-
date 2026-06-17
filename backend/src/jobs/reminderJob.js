const prisma = require('../config/database');
const notificationService = require('../services/notificationService');
const logger = require('../utils/logger');

function startReminderJob() {
  const interval = setInterval(async () => {
    try {
      const now = new Date();
      const soon = new Date(now.getTime() + 60 * 60 * 1000);
      const appointments = await prisma.appointment.findMany({
        where: { status: 'CONFIRMED', startTime: { gte: now, lte: soon } },
        include: { patient: { include: { user: true } } },
        take: 100
      });
      for (const appointment of appointments) {
        await notificationService.queue(appointment.patient.userId, 'APPOINTMENT_REMINDER', 'PUSH', { appointmentId: appointment.id });
      }
    } catch (error) {
      logger.error('Reminder job failed', { error: error.message });
    }
  }, 5 * 60 * 1000);
  interval.unref();
}

module.exports = { startReminderJob };
