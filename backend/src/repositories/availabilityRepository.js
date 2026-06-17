const prisma = require('../config/database');

class AvailabilityRepository {
  list(doctorId, from, to) {
    return prisma.doctorAvailability.findMany({
      where: {
        doctorId,
        status: 'ACTIVE',
        startTime: from ? { gte: from } : undefined,
        endTime: to ? { lte: to } : undefined
      },
      orderBy: { startTime: 'asc' }
    });
  }

  findActiveOverlap(doctorId, startTime, endTime, type) {
    return prisma.doctorAvailability.findFirst({
      where: {
        doctorId,
        status: 'ACTIVE',
        type: type ? type : undefined,
        startTime: { lt: endTime },
        endTime: { gt: startTime }
      }
    });
  }

  create(data) {
    return prisma.doctorAvailability.create({ data });
  }

  update(id, data) {
    return prisma.doctorAvailability.update({ where: { id }, data });
  }

  cancel(id) {
    return prisma.doctorAvailability.update({ where: { id }, data: { status: 'CANCELLED' } });
  }
}

module.exports = new AvailabilityRepository();
