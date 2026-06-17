const prisma = require('../config/database');
const availabilityRepository = require('../repositories/availabilityRepository');
const appointmentRepository = require('../repositories/appointmentRepository');
const AppError = require('../utils/AppError');
const { publishEvent } = require('../events/publisher');
const EVENTS = require('../constants/events');
const { getJson, setJson, delKeys } = require('../utils/cache');

class AvailabilityService {
  async list(doctorId, from, to) {
    const key = `availability:${doctorId}:${from || 'all'}:${to || 'all'}`;
    const cached = await getJson(key);
    if (cached) return cached;
    const data = await availabilityRepository.list(doctorId, from ? new Date(from) : undefined, to ? new Date(to) : undefined);
    await setJson(key, data, 180);
    return data;
  }

  async create(payload, user) {
    const doctorId = user.role === 'DOCTOR' ? user.doctorId : payload.doctorId;
    const startTime = new Date(payload.startTime);
    const endTime = new Date(payload.endTime);
    if (endTime <= startTime) throw new AppError('End time must be after start time', 422, 'INVALID_TIME_RANGE');
    const overlap = await availabilityRepository.findActiveOverlap(doctorId, startTime, endTime);
    if (overlap) throw new AppError('Overlapping availability exists', 409, 'OVERLAPPING_AVAILABILITY');
    const row = await availabilityRepository.create({
      doctorId,
      startTime,
      endTime,
      type: payload.type || 'AVAILABLE',
      reason: payload.reason,
      createdBy: user.id
    });
    await delKeys([`availability:${doctorId}`]);
    return row;
  }

  async markUnavailable(payload, user, correlationId) {
    const row = await this.create({ ...payload, type: payload.type }, user);
    const affected = await appointmentRepository.affectedByDoctorUnavailable(row.doctorId, row.startTime, row.endTime);
    await publishEvent(EVENTS.DOCTOR_UNAVAILABLE, {
      doctorId: row.doctorId,
      startTime: row.startTime,
      endTime: row.endTime,
      reason: row.reason,
      affectedAppointments: affected.length
    }, { actorUserId: user.id, correlationId });
    return { unavailabilityId: row.id, affectedAppointments: affected.length, reschedulerPreviewAvailable: affected.length > 0 };
  }

  async update(id, payload, user) {
    const existing = await prisma.doctorAvailability.findUnique({ where: { id } });
    if (!existing) throw new AppError('Availability not found', 404, 'NOT_FOUND');
    if (user.role === 'DOCTOR' && existing.doctorId !== user.doctorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    const data = { ...payload };
    if (payload.startTime) data.startTime = new Date(payload.startTime);
    if (payload.endTime) data.endTime = new Date(payload.endTime);
    const updated = await availabilityRepository.update(id, data);
    await delKeys([`availability:${existing.doctorId}`]);
    return updated;
  }

  async delete(id, user) {
    const existing = await prisma.doctorAvailability.findUnique({ where: { id } });
    if (!existing) throw new AppError('Availability not found', 404, 'NOT_FOUND');
    if (user.role === 'DOCTOR' && existing.doctorId !== user.doctorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    const row = await availabilityRepository.cancel(id);
    await delKeys([`availability:${existing.doctorId}`]);
    return row;
  }
}

module.exports = new AvailabilityService();
