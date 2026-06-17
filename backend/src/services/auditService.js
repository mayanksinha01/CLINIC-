const prisma = require('../config/database');

class AuditService {
  record({ actorUserId, action, resourceType, resourceId, correlationId, metadata, ipAddress, userAgent }) {
    return prisma.auditLog.create({
      data: {
        actorUserId,
        action,
        resourceType,
        resourceId,
        correlationId,
        metadata,
        ipAddress,
        userAgent
      }
    });
  }

  recordEvent(event) {
    return this.record({
      actorUserId: event.actorUserId,
      action: event.eventType,
      resourceType: event.eventType.replace(/([A-Z])/g, '_$1').toUpperCase(),
      resourceId: event.payload?.appointmentId || event.payload?.documentId || event.payload?.prescriptionId,
      correlationId: event.correlationId || event.eventId,
      metadata: { eventId: event.eventId, payload: event.payload }
    });
  }
}

module.exports = new AuditService();
