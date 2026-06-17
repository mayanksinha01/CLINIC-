const bcrypt = require('bcrypt');
const prisma = require('../config/database');
const env = require('../config/env');
const AppError = require('../utils/AppError');

class UserService {
  me(user) {
    return prisma.user.findUnique({
      where: { id: user.id },
      include: { role: true, patient: true, doctor: true }
    });
  }

  updatePatientProfile(user, payload) {
    if (!user.patientId) throw new AppError('Patient profile not found', 404, 'NOT_FOUND');
    return prisma.patient.update({ where: { id: user.patientId }, data: payload });
  }

  async createDoctor(payload) {
    const existing = await prisma.user.findUnique({ where: { email: payload.email.toLowerCase() } });
    if (existing) throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
    const role = await prisma.role.upsert({
      where: { name: 'DOCTOR' },
      update: {},
      create: { name: 'DOCTOR', description: 'Doctor role' }
    });
    const passwordHash = await bcrypt.hash(payload.password || 'ChangeMe!123456', env.bcryptRounds);
    return prisma.user.create({
      data: {
        roleId: role.id,
        email: payload.email.toLowerCase(),
        passwordHash,
        status: 'ACTIVE',
        emailVerified: false,
        doctor: {
          create: {
            firstName: payload.firstName,
            lastName: payload.lastName,
            specialization: payload.specialization,
            licenseNumber: payload.licenseNumber,
            consultationDurationMinutes: payload.consultationDurationMinutes || 30
          }
        }
      },
      include: { doctor: true, role: true }
    });
  }

  searchDoctors(query) {
    return prisma.doctor.findMany({
      where: {
        status: 'ACTIVE',
        specialization: query.specialization ? { contains: query.specialization, mode: 'insensitive' } : undefined,
        OR: query.q ? [
          { firstName: { contains: query.q, mode: 'insensitive' } },
          { lastName: { contains: query.q, mode: 'insensitive' } }
        ] : undefined
      },
      orderBy: { lastName: 'asc' },
      take: Math.min(Number(query.limit || 50), 100)
    });
  }

  updateDoctor(id, payload) {
    return prisma.doctor.update({ where: { id }, data: payload });
  }

  deactivateDoctor(id) {
    return prisma.doctor.update({ where: { id }, data: { status: 'INACTIVE' } });
  }
}

module.exports = new UserService();
