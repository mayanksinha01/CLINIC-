const jwt = require('jsonwebtoken');
const prisma = require('../config/database');
const env = require('../config/env');
const AppError = require('../utils/AppError');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');

    const decoded = jwt.verify(token, env.jwt.accessSecret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: { role: true, patient: true, doctor: true }
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new AppError('Invalid or inactive account', 401, 'INVALID_TOKEN');
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role.name,
      patientId: user.patient?.id,
      doctorId: user.doctor?.id
    };
    next();
  } catch (error) {
    next(error.isOperational ? error : new AppError('Invalid token', 401, 'INVALID_TOKEN'));
  }
}

module.exports = authenticate;
