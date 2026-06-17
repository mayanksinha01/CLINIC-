const prisma = require('../config/database');

class AppointmentRepository {
  findById(id) {
    return prisma.appointment.findUnique({
      where: { id },
      include: { patient: { include: { user: true } }, doctor: { include: { user: true } }, history: true }
    });
  }

  listForUser(user) {
    const where = user.role === 'PATIENT'
      ? { patientId: user.patientId }
      : user.role === 'DOCTOR'
        ? { doctorId: user.doctorId }
        : {};
    return prisma.appointment.findMany({ where, orderBy: { startTime: 'desc' }, include: { patient: true, doctor: true } });
  }

  async hasDoctorConflict(doctorId, startTime, endTime, tx = prisma) {
    return tx.appointment.findFirst({
      where: {
        doctorId,
        status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
        startTime: { lt: endTime },
        endTime: { gt: startTime }
      }
    });
  }

  async hasPatientConflict(patientId, startTime, endTime, tx = prisma) {
    return tx.appointment.findFirst({
      where: {
        patientId,
        status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
        startTime: { lt: endTime },
        endTime: { gt: startTime }
      }
    });
  }

  async createWithHistory(data, actorUserId) {
    return prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.create({ data });
      await tx.appointmentHistory.create({
        data: {
          appointmentId: appointment.id,
          oldStatus: null,
          newStatus: appointment.status,
          changedBy: actorUserId,
          changeReason: 'Appointment created'
        }
      });
      return appointment;
    });
  }

  updateWithHistory(id, data, actorUserId, reason) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.appointment.findUnique({ where: { id } });
      const appointment = await tx.appointment.update({ where: { id }, data });
      await tx.appointmentHistory.create({
        data: {
          appointmentId: id,
          oldStatus: existing.status,
          newStatus: appointment.status,
          changedBy: actorUserId,
          changeReason: reason
        }
      });
      return appointment;
    });
  }

  affectedByDoctorUnavailable(doctorId, startTime, endTime) {
    return prisma.appointment.findMany({
      where: {
        doctorId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        startTime: { lt: endTime },
        endTime: { gt: startTime }
      },
      orderBy: [{ priorityNumber: 'asc' }, { startTime: 'asc' }, { createdAt: 'asc' }]
    });
  }
}

module.exports = new AppointmentRepository();
