const { v4: uuid } = require('uuid');
const prisma = require('../config/database');
const appointmentRepository = require('../repositories/appointmentRepository');
const availabilityRepository = require('../repositories/availabilityRepository');
const AppError = require('../utils/AppError');
const { acquireLock, releaseLock } = require('../utils/cache');
const { publishEvent } = require('../events/publisher');
const EVENTS = require('../constants/events');

const planStore = new Map();

class ReschedulerService {
  async preview(payload, user) {
    const affected = await appointmentRepository.affectedByDoctorUnavailable(
      payload.doctorId,
      new Date(payload.affectedStartTime),
      new Date(payload.affectedEndTime)
    );
    const suggestions = await this.buildPlan(affected, payload);
    const planId = uuid();
    planStore.set(planId, { payload, suggestions, actorUserId: user.id, expiresAt: Date.now() + 10 * 60 * 1000 });
    return {
      planId,
      affectedAppointments: affected.length,
      suggestions,
      unresolved: suggestions.filter((item) => !item.newStartTime)
    };
  }

  async buildPlan(appointments, payload) {
    const doctor = await prisma.doctor.findUnique({ where: { id: payload.doctorId } });
    if (!doctor) throw new AppError('Doctor not found', 404, 'DOCTOR_NOT_FOUND');

    const searchStart = new Date(payload.preferredStartTime || payload.affectedEndTime);
    const searchEnd = new Date(searchStart.getTime() + 30 * 24 * 60 * 60000);
    const available = await availabilityRepository.list(payload.doctorId, searchStart, searchEnd);
    const existing = await prisma.appointment.findMany({
      where: { doctorId: payload.doctorId, status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] }, startTime: { gte: searchStart } }
    });

    const occupied = new Set(existing.map((row) => row.startTime.toISOString()));
    const suggestions = [];
    const cursorSlots = [];
    for (const window of available.filter((slot) => slot.type === 'AVAILABLE')) {
      for (let t = new Date(window.startTime); t < window.endTime; t = new Date(t.getTime() + doctor.consultationDurationMinutes * 60000)) {
        const end = new Date(t.getTime() + doctor.consultationDurationMinutes * 60000);
        if (end <= window.endTime && !occupied.has(t.toISOString())) cursorSlots.push({ startTime: t, endTime: end });
      }
    }

    const ordered = [...appointments].sort((a, b) =>
      a.priorityNumber - b.priorityNumber ||
      a.startTime - b.startTime ||
      a.createdAt - b.createdAt ||
      a.id.localeCompare(b.id)
    );

    for (const appointment of ordered) {
      const slot = cursorSlots.shift();
      if (!slot) {
        suggestions.push({ appointmentId: appointment.id, priorityNumber: appointment.priorityNumber, oldStartTime: appointment.startTime, newDoctorId: payload.doctorId, newStartTime: null });
      } else {
        suggestions.push({ appointmentId: appointment.id, priorityNumber: appointment.priorityNumber, oldStartTime: appointment.startTime, oldEndTime: appointment.endTime, newDoctorId: payload.doctorId, newStartTime: slot.startTime, newEndTime: slot.endTime });
      }
    }
    return suggestions;
  }

  async execute(planId, user, correlationId) {
    const plan = planStore.get(planId);
    if (!plan || plan.expiresAt < Date.now()) throw new AppError('Reschedule plan expired', 409, 'PLAN_EXPIRED');
    const batchId = uuid();
    const locks = [];

    try {
      for (const item of plan.suggestions.filter((s) => s.newStartTime)) {
        const key = `slot:${item.newDoctorId}:${new Date(item.newStartTime).toISOString()}`;
        const token = await acquireLock(key, 30000);
        if (!token) throw new AppError('Slot lock conflict', 409, 'SLOT_LOCK_CONFLICT');
        locks.push({ key, token });
      }

      const results = await prisma.$transaction(async (tx) => {
        const updated = [];
        for (const item of plan.suggestions.filter((s) => s.newStartTime)) {
          const current = await tx.appointment.findUnique({ where: { id: item.appointmentId } });
          if (!current) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
          const conflict = await tx.appointment.findFirst({
            where: {
              id: { not: current.id },
              doctorId: item.newDoctorId,
              status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
              startTime: { lt: item.newEndTime },
              endTime: { gt: item.newStartTime }
            }
          });
          if (conflict) throw new AppError('Double booking detected', 409, 'DOUBLE_BOOKING');

          const appointment = await tx.appointment.update({
            where: { id: current.id },
            data: {
              doctorId: item.newDoctorId,
              startTime: item.newStartTime,
              endTime: item.newEndTime,
              status: 'RESCHEDULED'
            }
          });
          await tx.appointmentHistory.create({
            data: {
              appointmentId: current.id,
              oldStatus: current.status,
              newStatus: 'RESCHEDULED',
              changedBy: user.id,
              changeReason: plan.payload.reason
            }
          });
          await tx.rescheduleHistory.create({
            data: {
              appointmentId: current.id,
              oldDoctorId: current.doctorId,
              newDoctorId: item.newDoctorId,
              oldStartTime: current.startTime,
              oldEndTime: current.endTime,
              newStartTime: item.newStartTime,
              newEndTime: item.newEndTime,
              reason: plan.payload.reason,
              initiatedBy: user.id,
              batchId
            }
          });
          updated.push(appointment);
        }
        return updated;
      });

      for (const appointment of results) {
        await publishEvent(EVENTS.APPOINTMENT_RESCHEDULED, { appointmentId: appointment.id, batchId }, { actorUserId: user.id, correlationId });
      }
      planStore.delete(planId);
      return { batchId, status: 'COMPLETED', rescheduledAppointments: results.length };
    } finally {
      await Promise.all(locks.map(({ key, token }) => releaseLock(key, token)));
    }
  }

  async respond(rescheduleId, accepted, user) {
    const row = await prisma.rescheduleHistory.findUnique({ where: { id: rescheduleId }, include: { appointment: true } });
    if (!row) throw new AppError('Reschedule record not found', 404, 'NOT_FOUND');
    if (user.role === 'PATIENT' && row.appointment.patientId !== user.patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    return prisma.rescheduleHistory.update({
      where: { id: rescheduleId },
      data: { patientResponse: accepted ? 'ACCEPTED' : 'REJECTED' }
    });
  }

  async handleDoctorUnavailable(event) {
    return this.preview({
      doctorId: event.payload.doctorId,
      affectedStartTime: event.payload.startTime,
      affectedEndTime: event.payload.endTime,
      preferredStartTime: event.payload.endTime,
      reason: event.payload.reason,
      sameDoctorOnly: true
    }, { id: event.actorUserId || event.eventId });
  }
}

module.exports = new ReschedulerService();
