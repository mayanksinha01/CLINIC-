const reschedulerService = require('../src/services/reschedulerService');
const appointmentRepository = require('../src/repositories/appointmentRepository');
const availabilityRepository = require('../src/repositories/availabilityRepository');
const prisma = require('../src/config/database');

jest.mock('../src/repositories/appointmentRepository');
jest.mock('../src/repositories/availabilityRepository');
jest.mock('../src/config/database', () => ({
  doctor: { findUnique: jest.fn() },
  appointment: { findMany: jest.fn() }
}));

describe('ReschedulerService', () => {
  it('preserves priority order when building suggestions', async () => {
    prisma.doctor.findUnique.mockResolvedValue({ id: 'd1', consultationDurationMinutes: 30 });
    prisma.appointment.findMany.mockResolvedValue([]);
    availabilityRepository.list.mockResolvedValue([
      { type: 'AVAILABLE', startTime: new Date('2099-01-02T09:00:00Z'), endTime: new Date('2099-01-02T10:00:00Z') }
    ]);
    appointmentRepository.affectedByDoctorUnavailable.mockResolvedValue([
      { id: 'a2', priorityNumber: 2, startTime: new Date('2099-01-01T09:30:00Z'), endTime: new Date('2099-01-01T10:00:00Z'), createdAt: new Date('2099-01-01T08:00:00Z') },
      { id: 'a1', priorityNumber: 1, startTime: new Date('2099-01-01T09:00:00Z'), endTime: new Date('2099-01-01T09:30:00Z'), createdAt: new Date('2099-01-01T08:00:00Z') }
    ]);

    const preview = await reschedulerService.preview({
      doctorId: 'd1',
      affectedStartTime: '2099-01-01T00:00:00Z',
      affectedEndTime: '2099-01-01T23:59:59Z',
      preferredStartTime: '2099-01-02T09:00:00Z',
      reason: 'Emergency'
    }, { id: 'admin' });

    expect(preview.suggestions[0].appointmentId).toBe('a1');
    expect(preview.suggestions[1].appointmentId).toBe('a2');
  });
});
