const PDFDocument = require('pdfkit');
const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { encrypt } = require('../utils/crypto');
const { publishEvent } = require('../events/publisher');
const EVENTS = require('../constants/events');

class PrescriptionService {
  async create(payload, user, correlationId) {
    const consultation = await prisma.consultation.findUnique({ where: { id: payload.consultationId } });
    if (!consultation) throw new AppError('Consultation not found', 404, 'NOT_FOUND');
    if (user.role === 'DOCTOR' && consultation.doctorId !== user.doctorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');

    const prescription = await prisma.prescription.create({
      data: {
        consultationId: consultation.id,
        patientId: consultation.patientId,
        doctorId: consultation.doctorId,
        medicationsEncrypted: { encrypted: encrypt(payload.medications) },
        instructionsEncrypted: encrypt(payload.instructions),
        pdfS3Key: `prescriptions/${consultation.patientId}/${Date.now()}.pdf`
      }
    });
    await publishEvent(EVENTS.PRESCRIPTION_CREATED, { prescriptionId: prescription.id, patientId: prescription.patientId }, { actorUserId: user.id, correlationId });
    return prescription;
  }

  async update(id, payload, user) {
    const existing = await this.get(id, user);
    return prisma.prescription.update({
      where: { id: existing.id },
      data: {
        medicationsEncrypted: payload.medications ? { encrypted: encrypt(payload.medications) } : undefined,
        instructionsEncrypted: payload.instructions ? encrypt(payload.instructions) : undefined
      }
    });
  }

  async get(id, user) {
    const row = await prisma.prescription.findUnique({ where: { id } });
    if (!row) throw new AppError('Prescription not found', 404, 'NOT_FOUND');
    if (user.role === 'PATIENT' && row.patientId !== user.patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    if (user.role === 'DOCTOR' && row.doctorId !== user.doctorId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    return row;
  }

  history(user, patientId) {
    return prisma.prescription.findMany({
      where: user.role === 'PATIENT' ? { patientId: user.patientId } : { patientId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async generatePdfBuffer(prescription) {
    const doc = new PDFDocument({ margin: 40 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.fontSize(18).text('Smart Clinic Prescription');
    doc.moveDown();
    doc.fontSize(10).text(`Prescription ID: ${prescription.id}`);
    doc.text(`Created: ${prescription.createdAt.toISOString()}`);
    doc.end();
    return new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  }
}

module.exports = new PrescriptionService();
