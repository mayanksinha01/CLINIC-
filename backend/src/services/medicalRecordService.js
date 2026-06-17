const prisma = require('../config/database');
const AppError = require('../utils/AppError');
const { assertAllowedFile, createUploadUrl, createDownloadUrl, deleteObject } = require('../utils/s3Storage');
const { publishEvent } = require('../events/publisher');
const EVENTS = require('../constants/events');
const { getJson, setJson, delKeys } = require('../utils/cache');

class MedicalRecordService {
  async uploadIntent(payload, user, correlationId) {
    const patientId = user.role === 'PATIENT' ? user.patientId : payload.patientId;
    if (!patientId) throw new AppError('Patient ID is required', 422, 'PATIENT_REQUIRED');
    assertAllowedFile(payload.contentType, payload.sizeBytes);

    const key = `patients/${patientId}/records/${Date.now()}-${payload.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const result = await prisma.$transaction(async (tx) => {
      const record = await tx.medicalRecord.create({
        data: { patientId, recordType: payload.recordType, title: payload.title, currentVersion: 1 }
      });
      const document = await tx.document.create({
        data: {
          medicalRecordId: record.id,
          version: 1,
          s3Key: key,
          fileName: payload.fileName,
          contentType: payload.contentType,
          sizeBytes: BigInt(payload.sizeBytes),
          uploadedBy: user.id
        }
      });
      return { record, document };
    });
    const uploadUrl = await createUploadUrl(key, payload.contentType);
    await delKeys([`medical-history:${patientId}`]);
    await publishEvent(EVENTS.DOCUMENT_UPLOADED, { medicalRecordId: result.record.id, documentId: result.document.id, patientId }, { actorUserId: user.id, correlationId });
    return { medicalRecordId: result.record.id, documentId: result.document.id, version: 1, uploadUrl, expiresInSeconds: 300 };
  }

  async history(user, patientId) {
    const id = user.role === 'PATIENT' ? user.patientId : patientId;
    const key = `medical-history:${id}`;
    const cached = await getJson(key);
    if (cached) return cached;
    const data = await prisma.medicalRecord.findMany({
      where: { patientId: id, deletedAt: null },
      include: { documents: true },
      orderBy: { createdAt: 'desc' }
    });
    await setJson(key, data, 120);
    return data;
  }

  async download(id, user) {
    const record = await prisma.medicalRecord.findUnique({ where: { id }, include: { documents: { orderBy: { version: 'desc' }, take: 1 } } });
    if (!record || record.deletedAt) throw new AppError('Medical record not found', 404, 'NOT_FOUND');
    if (user.role === 'PATIENT' && record.patientId !== user.patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    const document = record.documents[0];
    if (!document || document.malwareScanStatus === 'INFECTED') throw new AppError('Document unavailable', 423, 'DOCUMENT_UNAVAILABLE');
    return { downloadUrl: await createDownloadUrl(document.s3Key), expiresInSeconds: 300 };
  }

  async remove(id, user) {
    const record = await prisma.medicalRecord.findUnique({ where: { id }, include: { documents: true } });
    if (!record) throw new AppError('Medical record not found', 404, 'NOT_FOUND');
    if (user.role === 'PATIENT' && record.patientId !== user.patientId) throw new AppError('Forbidden', 403, 'FORBIDDEN');
    await prisma.medicalRecord.update({ where: { id }, data: { deletedAt: new Date() } });
    await delKeys([`medical-history:${record.patientId}`]);
    return { deleted: true };
  }
}

module.exports = new MedicalRecordService();
