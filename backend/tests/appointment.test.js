const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/config/database');
const appointmentService = require('../src/services/appointmentService');

jest.mock('../src/config/database', () => ({
  user: {
    findUnique: jest.fn()
  }
}));
jest.mock('../src/services/appointmentService');

describe('Appointment API', () => {
  beforeEach(() => jest.resetAllMocks());

  it('creates an appointment for a patient', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-id',
      email: 'p@example.com',
      status: 'ACTIVE',
      role: { name: 'PATIENT' },
      patient: { id: '11111111-1111-4111-8111-111111111111' }
    });
    appointmentService.create.mockResolvedValue({ id: 'appointment-id', status: 'CONFIRMED' });
    const token = jwt.sign({ sub: 'user-id' }, process.env.JWT_ACCESS_SECRET);

    const response = await request(app)
      .post('/api/v1/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        doctorId: '22222222-2222-4222-8222-222222222222',
        startTime: '2099-01-01T10:00:00Z',
        reason: 'Follow up'
      });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('CONFIRMED');
  });
});
