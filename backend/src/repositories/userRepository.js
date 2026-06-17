const prisma = require('../config/database');

class UserRepository {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email }, include: { role: true, patient: true, doctor: true } });
  }

  findById(id) {
    return prisma.user.findUnique({ where: { id }, include: { role: true, patient: true, doctor: true } });
  }

  findRole(name) {
    return prisma.role.findUnique({ where: { name } });
  }

  async createPatientUser(data) {
    return prisma.$transaction(async (tx) => {
      const role = await tx.role.upsert({
        where: { name: 'PATIENT' },
        update: {},
        create: { name: 'PATIENT', description: 'Patient role' }
      });
      const user = await tx.user.create({
        data: {
          roleId: role.id,
          email: data.email,
          passwordHash: data.passwordHash,
          phone: data.phone,
          status: 'ACTIVE',
          emailVerified: false,
          patient: {
            create: {
              firstName: data.firstName,
              lastName: data.lastName,
              dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
              gender: data.gender
            }
          }
        },
        include: { role: true, patient: true }
      });
      return user;
    });
  }

  updateLastLogin(id) {
    return prisma.user.update({ where: { id }, data: { lastLoginAt: new Date() }, include: { role: true, patient: true, doctor: true } });
  }

  saveRefreshToken(data) {
    return prisma.refreshToken.create({ data });
  }

  findRefreshToken(tokenHash) {
    return prisma.refreshToken.findFirst({ where: { tokenHash, revoked: false }, include: { user: { include: { role: true, patient: true, doctor: true } } } });
  }

  revokeRefreshToken(tokenHash) {
    return prisma.refreshToken.updateMany({ where: { tokenHash }, data: { revoked: true } });
  }

  setPassword(userId, passwordHash) {
    return prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  }
}

module.exports = new UserRepository();
