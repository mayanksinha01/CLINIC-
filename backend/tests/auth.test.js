const request = require('supertest');

jest.mock('../src/services/authService', () => ({
  register: jest.fn(),
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
  forgotPassword: jest.fn(),
  resetPassword: jest.fn()
}));
jest.mock('../src/config/database', () => ({}));

const authService = require('../src/services/authService');
const app = require('../src/app');

describe('Authentication API', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers a patient', async () => {
    authService.register.mockResolvedValue({ userId: '11111111-1111-4111-8111-111111111111', patientId: '22222222-2222-4222-8222-222222222222', emailVerificationRequired: true });

    const response = await request(app).post('/api/v1/auth/register').send({
      email: 'patient@example.com',
      password: 'StrongPassword!123',
      firstName: 'Asha',
      lastName: 'Rao'
    });

    expect(response.status).toBe(201);
    expect(response.body.userId).toBeDefined();
  });

  it('rejects invalid registration input', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({ email: 'bad' });
    expect(response.status).toBe(422);
  });

  it('logs in', async () => {
    authService.login.mockResolvedValue({ accessToken: 'a', refreshToken: 'r', expiresInSeconds: 900, user: { id: 'u', role: 'PATIENT' } });
    const response = await request(app).post('/api/v1/auth/login').send({ email: 'patient@example.com', password: 'StrongPassword!123' });
    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBe('a');
  });
});
