const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { signAccessToken, signRefreshToken, hashToken } = require('../utils/tokens');

class AuthService {
  async register(payload) {
    const existing = await userRepository.findByEmail(payload.email.toLowerCase());
    if (existing) throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');

    const passwordHash = await bcrypt.hash(payload.password, env.bcryptRounds);
    const user = await userRepository.createPatientUser({
      ...payload,
      email: payload.email.toLowerCase(),
      passwordHash
    });

    return { userId: user.id, patientId: user.patient.id, emailVerificationRequired: true };
  }

  async login({ email, password }) {
    const user = await userRepository.findByEmail(email.toLowerCase());
    if (!user) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    if (user.status !== 'ACTIVE') throw new AppError('Account is not active', 403, 'ACCOUNT_INACTIVE');

    const updated = await userRepository.updateLastLogin(user.id);
    const accessToken = signAccessToken(updated);
    const refreshToken = signRefreshToken(updated);
    const decoded = jwt.decode(refreshToken);
    await userRepository.saveRefreshToken({
      userId: updated.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(decoded.exp * 1000)
    });

    return {
      accessToken,
      refreshToken,
      expiresInSeconds: 900,
      user: { id: updated.id, role: updated.role.name, patientId: updated.patient?.id, doctorId: updated.doctor?.id }
    };
  }

  async refresh(refreshToken) {
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, env.jwt.refreshSecret);
    } catch {
      throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }
    const stored = await userRepository.findRefreshToken(hashToken(refreshToken));
    if (!stored || stored.expiresAt < new Date() || stored.userId !== decoded.sub) {
      throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    await userRepository.revokeRefreshToken(hashToken(refreshToken));
    const accessToken = signAccessToken(stored.user);
    const newRefreshToken = signRefreshToken(stored.user);
    const newDecoded = jwt.decode(newRefreshToken);
    await userRepository.saveRefreshToken({
      userId: stored.userId,
      tokenHash: hashToken(newRefreshToken),
      expiresAt: new Date(newDecoded.exp * 1000)
    });

    return { accessToken, refreshToken: newRefreshToken, expiresInSeconds: 900 };
  }

  async logout(refreshToken) {
    if (refreshToken) await userRepository.revokeRefreshToken(hashToken(refreshToken));
  }

  async forgotPassword(email) {
    return { message: 'If the account exists, password reset instructions will be sent' };
  }

  async resetPassword({ userId, newPassword }) {
    const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
    await userRepository.setPassword(userId, passwordHash);
    return { message: 'Password reset successful' };
  }
}

module.exports = new AuthService();
