# Smart Clinic Backend

Express.js, Prisma, PostgreSQL, Redis, RabbitMQ, and AWS S3 backend for the Smart Clinic Appointment and Medical Record Management System.

## Features

- JWT authentication with refresh tokens and bcrypt.
- RBAC for `PATIENT`, `DOCTOR`, and `SUPERVISOR`.
- Appointment booking with slot validation and double-booking protection.
- Doctor availability, leave, and emergency unavailability.
- Consultation notes, prescriptions, and PDF support.
- Secure medical document upload/download through S3 signed URLs.
- Event-driven notifications, audit logging, and rescheduler workflows.
- Redis caching and distributed slot locks.
- Swagger documentation at `/api-docs`.

## Local Setup

```bash
cd backend
cp .env.example .env
docker compose up -d postgres redis rabbitmq
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

Health check:

```bash
curl http://localhost:4000/health
```

## API Groups

- `/api/v1/auth`
- `/api/v1/appointments`
- `/api/v1/availability`
- `/api/v1/consultations`
- `/api/v1/prescriptions`
- `/api/v1/medical-records`
- `/api/v1/rescheduler`
- `/api/v1/notifications`
- `/api/v1/admin`

## Production Notes

- Replace all secrets in `.env`.
- Use AWS Secrets Manager and KMS.
- Run Prisma migrations through CI/CD.
- Use RDS PostgreSQL Multi-AZ, ElastiCache Redis, S3 private buckets, and Amazon MQ/MSK.
- Keep PHI out of logs, traces, and metrics labels.
