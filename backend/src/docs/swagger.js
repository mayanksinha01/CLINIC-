const swaggerJsdoc = require('swagger-jsdoc');

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Smart Clinic Backend API',
      version: '1.0.0',
      description: 'Production REST API for appointment, consultation, prescription, medical record, notification, and rescheduler services.'
    },
    security: [{ bearerAuth: [] }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    paths: {
      '/api/v1/auth/register': { post: { summary: 'Register patient', responses: { 201: { description: 'Registered' } } } },
      '/api/v1/auth/login': { post: { summary: 'Login', responses: { 200: { description: 'Authenticated' } } } },
      '/api/v1/appointments': { get: { summary: 'List appointments' }, post: { summary: 'Create appointment' } },
      '/api/v1/availability': { post: { summary: 'Create doctor availability' } },
      '/api/v1/availability/unavailable': { post: { summary: 'Mark doctor unavailable' } },
      '/api/v1/consultations': { get: { summary: 'Consultation history' }, post: { summary: 'Create consultation' } },
      '/api/v1/prescriptions': { get: { summary: 'Prescription history' }, post: { summary: 'Create prescription' } },
      '/api/v1/medical-records': { get: { summary: 'Medical history' } },
      '/api/v1/medical-records/upload-intent': { post: { summary: 'Create secure S3 upload intent' } },
      '/api/v1/rescheduler/preview': { post: { summary: 'Preview appointment reschedule plan' } },
      '/api/v1/rescheduler/execute': { post: { summary: 'Execute appointment reschedule plan' } },
      '/api/v1/notifications': { get: { summary: 'List notifications' } },
      '/api/v1/admin/doctors': { post: { summary: 'Create doctor' } }
    }
  },
  apis: []
});

module.exports = swaggerSpec;
