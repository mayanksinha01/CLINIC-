const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient({
  log: [
    { level: 'error', emit: 'event' },
    { level: 'warn', emit: 'event' }
  ]
});

prisma.$on('error', (event) => logger.error('Prisma error', event));
prisma.$on('warn', (event) => logger.warn('Prisma warning', event));

module.exports = prisma;
