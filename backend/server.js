const http = require('http');
const app = require('./src/app');
const env = require('./src/config/env');
const logger = require('./src/utils/logger');
const prisma = require('./src/config/database');
//const { connectRedis } = require('./src/config/redis');
const { startConsumers } = require('./src/queues');
const { startNotificationJob } = require('./src/jobs/notificationJob');
const { startReminderJob } = require('./src/jobs/reminderJob');
const { initSockets } = require('./src/sockets');

async function bootstrap() {
  if (env.nodeEnv !== 'test') {
    //await connectRedis().catch((error) => logger.warn('Redis unavailable', { error: error.message }));
    await startConsumers().catch((error) => logger.warn('RabbitMQ consumers unavailable', { error: error.message }));
    startNotificationJob();
    startReminderJob();
  }

  const server = http.createServer(app);
  initSockets(server);
  server.listen(env.port, () => logger.info(`Server listening on port ${env.port}`));

  const shutdown = async () => {
    logger.info('Shutting down');
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((error) => {
  logger.error('Bootstrap failed', { error: error.message, stack: error.stack });
  process.exit(1);
});
