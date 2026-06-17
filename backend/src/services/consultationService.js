const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { encrypt } = require('../utils/crypto');
const { publishEvent } = require('../events/publisher');
const EVENTS = require('../constants/events');

class ConsultationService {
  async create(payload, user, correlationId) {
    const appointment = await prisma.appointment.findUnique({ where: { id: payload.appointmentId } });
    if (!appointment) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
    if (user.role === 'DOCTOR' && appointment.doctorId !== user.doctorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

    const consultation = await prisma.$transaction(async (tx) => {
      const row = await tx.consultation.create({
        data: {
          appointmentId: appointment.id,
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          notesEncrypted: encrypt(payload.notes),
          diagnosisEncrypted: encrypt(payload.diagnosis),
          treatmentEncrypted: encrypt(payload.treatmentNotes),
          status: payload.status || 'COMPLETED',
          completedAt: payload.status === 'OPEN' ? null : new Date()
        }
      });
      if (row.status === 'COMPLETED') {
        await tx.appointment.update({ where: { id: appointment.id }, data: { status: 'COMPLETED' } });
        await tx.appointmentHistory.create({
          data: {
            appointmentId: appointment.id,
            oldStatus: appointment.status,
            newStatus: 'COMPLETED',
            changedBy: user.id,
            changeReason: 'Consultation completed'
          }
        });
      }
      return row;
    });
    await publishEvent(EVENTS.APPOINTMENT_COMPLETED, { appointmentId: appointment.id, consultationId: consultation.id }, { actorUserId: user.id, correlationId });
    return consultation;
  }

  async get(id, user) {
    const row = await prisma.consultation.findUnique({ where: { id }, include: { prescriptions: true } });
    if (!row) throw new AppError('Consultation not found', 404, 'NOT_FOUND');
    if (user.role === 'PATIENT' && row.patientId !== user.patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (user.role === 'DOCTOR' && row.doctorId !== user.doctorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    return row;
  }

  history(user, patientId) {
    const where = user.role === 'PATIENT' ? { patientId: user.patientId } : { patientId };
    return prisma.consultation.findMany({ where, orderBy: { createdAt: 'desc' }, include: { prescriptions: true } });
  }

  update(id, payload, user) {
    return prisma.consultation.update({
      where: { id },
      data: {
        notesEncrypted: payload.notes ? encrypt(payload.notes) : undefined,
        diagnosisEncrypted: payload.diagnosis ? encrypt(payload.diagnosis) : undefined,
        treatmentEncrypted: payload.treatmentNotes ? encrypt(payload.treatmentNotes) : undefined,
        status: 'AMENDED'
      }
    });
  }
}

module.exports = new ConsultationService();
