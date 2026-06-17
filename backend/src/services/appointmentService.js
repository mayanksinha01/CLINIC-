const prisma = require('../config/database');
const appointmentRepository = require('../repositories/appointmentRepository');
const availabilityRepository = require('../repositories/availabilityRepository');
const AppError = require('../utils/AppError');
const { publishEvent } = require('../events/publisher');
const EVENTS = require('../constants/events');
const { getJson, setJson, delKeys } = require('../utils/cache');

class AppointmentService {
  async create(payload, user, correlationId) {
    const patientId = user.role === 'PATIENT' ? user.patientId : payload.patientId;
    if (!patientId) throw new AppError('Patient ID is required', 422, 'PATIENT_REQUIRED');

    const doctor = await prisma.doctor.findUnique({ where: { id: payload.doctorId } });
    if (!doctor || doctor.status !== 'ACTIVE') throw new AppError('Doctor unavailable', 404, 'DOCTOR_UNAVAILABLE');

    const startTime = new Date(payload.startTime);
    if (startTime <= new Date()) throw new AppError('Cannot book past appointments', 422, 'PAST_APPOINTMENT');
    const endTime = new Date(startTime.getTime() + doctor.consultationDurationMinutes * 60000);

    const availability = await availabilityRepository.findActiveOverlap(doctor.id, startTime, endTime, 'AVAILABLE');
    const blocked = await availabilityRepository.findActiveOverlap(doctor.id, startTime, endTime);
    if (!availability || (blocked && blocked.type !== 'AVAILABLE')) {
      throw new AppError('Slot is not available', 409, 'INVALID_SLOT');
    }

    const conflict = await appointmentRepository.hasDoctorConflict(doctor.id, startTime, endTime);
    if (conflict) throw new AppError('Doctor is already booked', 409, 'DOUBLE_BOOKING');

    const patientConflict = await appointmentRepository.hasPatientConflict(patientId, startTime, endTime);
    if (patientConflict) throw new AppError('Patient has a conflicting appointment', 409, 'PATIENT_CONFLICT');

    const priorityNumber = await prisma.appointment.count({ where: { doctorId: doctor.id } }) + 1;
    const appointment = await appointmentRepository.createWithHistory({
      patientId,
      doctorId: doctor.id,
      startTime,
      endTime,
      status: 'CONFIRMED',
      priorityNumber,
      reason: payload.reason,
      idempotencyKey: payload.idempotencyKey
    }, user.id);

    await delKeys([`availability:${doctor.id}`]);
    await publishEvent(EVENTS.APPOINTMENT_BOOKED, { appointmentId: appointment.id }, { actorUserId: user.id, correlationId });
    return appointment;
  }

  async list(user) {
    return appointmentRepository.listForUser(user);
  }

  async get(id, user) {
    const appointment = await appointmentRepository.findById(id);
    if (!appointment) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
    this.assertAppointmentAccess(appointment, user);
    return appointment;
  }

  async update(id, payload, user) {
    const appointment = await this.get(id, user);
    if (payload.startTime) {
      const startTime = new Date(payload.startTime);
      if (startTime <= new Date()) throw new AppError('Cannot schedule in the past', 422, 'PAST_APPOINTMENT');
      const doctor = await prisma.doctor.findUnique({ where: { id: payload.doctorId || appointment.doctorId } });
      const endTime = new Date(startTime.getTime() + doctor.consultationDurationMinutes * 60000);
      const conflict = await appointmentRepository.hasDoctorConflict(doctor.id, startTime, endTime);
      if (conflict && conflict.id !== id) throw new AppError('Doctor is already booked', 409, 'DOUBLE_BOOKING');
      payload.startTime = startTime;
      payload.endTime = endTime;
    }
    return appointmentRepository.updateWithHistory(id, payload, user.id, 'Appointment updated');
  }

  async cancel(id, reason, user, correlationId) {
    const appointment = await this.get(id, user);
    if (appointment.status === 'COMPLETED') throw new AppError('Completed appointments cannot be cancelled', 409, 'INVALID_STATUS');
    const updated = await appointmentRepository.updateWithHistory(id, { status: 'CANCELLED' }, user.id, reason || 'Appointment cancelled');
    await publishEvent(EVENTS.APPOINTMENT_CANCELLED, { appointmentId: id }, { actorUserId: user.id, correlationId });
    return updated;
  }

  async complete(id, user, correlationId) {
    const appointment = await this.get(id, user);
    if (user.role === 'DOCTOR' && appointment.doctorId !== user.doctorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    const updated = await appointmentRepository.updateWithHistory(id, { status: 'COMPLETED' }, user.id, 'Appointment completed');
    await publishEvent(EVENTS.APPOINTMENT_COMPLETED, { appointmentId: id }, { actorUserId: user.id, correlationId });
    return updated;
  }

  async cachedSlots(doctorId) {
    const key = `appointment-slots:${doctorId}`;
    const cached = await getJson(key);
    if (cached) return cached;
    const slots = await prisma.appointment.findMany({
      where: { doctorId, status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] } },
      select: { startTime: true, endTime: true, status: true },
      orderBy: { startTime: 'asc' }
    });
    await setJson(key, slots, 120);
    return slots;
  }

  assertAppointmentAccess(appointment, user) {
    if (user.role === 'SUPERVISOR') return;
    if (user.role === 'PATIENT' && appointment.patientId === user.patientId) return;
    if (user.role === 'DOCTOR' && appointment.doctorId === user.doctorId) return;
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }
}

module.exports = new AppointmentService();
