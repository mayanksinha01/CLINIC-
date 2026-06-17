# Smart Clinic Appointment & Medical Record Management System

Production-grade backend system design for a healthcare SaaS platform serving real hospitals and clinics.

This document focuses on backend architecture, data ownership, fault tolerance, security, scalability, and deployment. It does not redesign product features.

## 1. High-Level Backend Architecture

```mermaid
flowchart TB
    Clients[Patient / Doctor / Admin Web and Mobile Apps] --> CDN[CloudFront CDN]
    CDN --> WAF[AWS WAF]
    WAF --> ALB[Application Load Balancer]
    ALB --> Gateway[API Gateway]

    Gateway --> Auth[Authentication Service]
    Gateway --> User[User Service]
    Gateway --> Patient[Patient Service]
    Gateway --> Doctor[Doctor Service]
    Gateway --> Appointment[Appointment Service]
    Gateway --> Availability[Availability Service]
    Gateway --> Consultation[Consultation Service]
    Gateway --> Prescription[Prescription Service]
    Gateway --> Records[Medical Record Service]
    Gateway --> Admin[Admin APIs]

    Appointment --> Redis[(Redis Cache and Locks)]
    Availability --> Redis
    Gateway --> Redis

    Auth --> Pg[(PostgreSQL Primary)]
    User --> Pg
    Patient --> Pg
    Doctor --> Pg
    Appointment --> Pg
    Availability --> Pg
    Consultation --> Pg
    Prescription --> Pg
    Records --> Pg

    Pg --> Replicas[(PostgreSQL Read Replicas)]

    Records --> S3[(S3 Private Buckets)]
    Prescription --> S3

    Appointment --> Broker[(RabbitMQ or Kafka)]
    Availability --> Broker
    Consultation --> Broker
    Prescription --> Broker
    Records --> Broker
    Broker --> Notification[Notification Service]
    Broker --> Rescheduler[Appointment Rescheduler Service]
    Broker --> Audit[Audit Service]
    Broker --> Analytics[Analytics Service]

    Notification --> Email[Email Provider / SES]
    Notification --> SMS[SMS Provider / SNS]
    Notification --> Push[Push Provider]

    Services[All Services] --> Logs[ELK / OpenSearch]
    Services --> Metrics[Prometheus]
    Metrics --> Grafana[Grafana]
    Services --> Tracing[Distributed Tracing]
```

## 2. Service Architecture

All services are NestJS applications. Services are stateless and horizontally scalable. Database writes are performed by the owning service. Cross-service communication should prefer events for asynchronous workflows and synchronous APIs only when immediate consistency is required.

| Service | Responsibilities | Owns Writes To | Synchronous Dependencies | Publishes |
|---|---|---|---|---|
| API Gateway | Routing, auth enforcement, request validation, rate limiting, request IDs, response shaping | None | Auth, downstream APIs | None |
| Authentication Service | Registration, login, JWTs, refresh-token rotation, password reset, email verification, MFA-ready auth flows | `users`, `roles`, auth token tables | User Service for profile creation workflow | UserRegistered, UserLoggedIn |
| User Service | Base user profile, role assignment, account lifecycle | `users`, `roles` if separated from Auth | Auth | UserUpdated |
| Patient Service | Patient demographics, profile, patient dashboard projections | `patients` | User, Appointment, Records via read APIs/events | PatientUpdated |
| Doctor Service | Doctor profile, specialization, licensing, status | `doctors` | User | DoctorCreated, DoctorUpdated |
| Appointment Service | Booking, cancellation, appointment lifecycle, history, slot conflict enforcement | `appointments`, `appointment_history` | Availability, Patient, Doctor | AppointmentBooked, AppointmentCancelled, AppointmentCompleted |
| Availability Service | Doctor availability, blocked slots, leave, emergency unavailability | `doctor_availability` | Doctor | DoctorUnavailable, AvailabilityChanged |
| Consultation Service | Consultation notes, encounter completion, doctor-patient clinical relationship validation | `consultations` | Appointment, Records | AppointmentCompleted |
| Prescription Service | Medication orders, prescription PDF generation, prescription document metadata | `prescriptions`, S3 objects | Consultation, Records | PrescriptionGenerated |
| Medical Record Service | Medical record metadata, document versions, signed upload/download URLs, file access policies | `medical_records`, `documents`, S3 objects | Patient, Doctor | DocumentUploaded |
| Notification Service | Email, SMS, push templates, delivery status, retries, reminders | `notifications` | External providers | NotificationSent, NotificationFailed |
| Appointment Rescheduler Service | Affected appointment detection, slot suggestion, priority queue ordering, reschedule execution | `reschedule_history`, updates through Appointment service or controlled DB transaction boundary | Appointment, Availability, Notification | AppointmentRescheduled |
| Audit Service | Immutable audit log ingestion for security, medical access, admin actions, reschedule history | `audit_logs` | None | None |
| Analytics Service | Operational metrics, materialized read models, dashboards | Analytics read models | Read replica/event stream | None |

### Service Boundary Rules

- Appointment conflicts are enforced in the database, not only in application code.
- Medical document binaries never enter PostgreSQL; only metadata, checksum, and S3 key are stored.
- Audit logging is append-only and cannot be modified by normal service users.
- Rescheduler execution must be idempotent using `idempotency_key` or `plan_id`.
- Services emit domain events through an outbox pattern after local transaction commit.

## 3. Microservices Diagram

```mermaid
flowchart LR
    Gateway[API Gateway]
    Auth[Authentication]
    User[User]
    Patient[Patient]
    Doctor[Doctor]
    Appt[Appointment]
    Avail[Availability]
    Consult[Consultation]
    Rx[Prescription]
    Records[Medical Record]
    Notify[Notification]
    Resched[Rescheduler]
    Audit[Audit]
    Analytics[Analytics]
    Broker[(RabbitMQ/Kafka)]
    Pg[(PostgreSQL)]
    Redis[(Redis)]
    S3[(S3)]

    Gateway --> Auth
    Gateway --> User
    Gateway --> Patient
    Gateway --> Doctor
    Gateway --> Appt
    Gateway --> Avail
    Gateway --> Consult
    Gateway --> Rx
    Gateway --> Records

    Appt <--> Redis
    Avail <--> Redis
    Gateway --> Redis

    Auth --> Pg
    User --> Pg
    Patient --> Pg
    Doctor --> Pg
    Appt --> Pg
    Avail --> Pg
    Consult --> Pg
    Rx --> Pg
    Records --> Pg
    Notify --> Pg
    Resched --> Pg
    Audit --> Pg

    Records --> S3
    Rx --> S3

    Auth --> Broker
    User --> Broker
    Doctor --> Broker
    Appt --> Broker
    Avail --> Broker
    Consult --> Broker
    Rx --> Broker
    Records --> Broker
    Resched --> Broker

    Broker --> Notify
    Broker --> Resched
    Broker --> Audit
    Broker --> Analytics
```

## 4. Database ER Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigned_to
    USERS ||--o| PATIENTS : patient_profile
    USERS ||--o| DOCTORS : doctor_profile
    PATIENTS ||--o{ APPOINTMENTS : books
    DOCTORS ||--o{ APPOINTMENTS : attends
    DOCTORS ||--o{ DOCTOR_AVAILABILITY : owns
    APPOINTMENTS ||--o{ APPOINTMENT_HISTORY : has
    APPOINTMENTS ||--o| CONSULTATIONS : results_in
    CONSULTATIONS ||--o{ PRESCRIPTIONS : creates
    PATIENTS ||--o{ MEDICAL_RECORDS : owns
    MEDICAL_RECORDS ||--o{ DOCUMENTS : versions
    USERS ||--o{ NOTIFICATIONS : receives
    APPOINTMENTS ||--o{ RESCHEDULE_HISTORY : rescheduled_by
    USERS ||--o{ AUDIT_LOGS : actor

    ROLES {
        uuid id PK
        varchar name UK
        text description
    }
    USERS {
        uuid id PK
        uuid role_id FK
        varchar email UK
        text password_hash
        varchar phone
        varchar status
        boolean email_verified
        timestamptz created_at
        timestamptz updated_at
    }
    PATIENTS {
        uuid id PK
        uuid user_id FK
        varchar first_name
        varchar last_name
        date date_of_birth
        varchar gender
        jsonb address
    }
    DOCTORS {
        uuid id PK
        uuid user_id FK
        varchar first_name
        varchar last_name
        varchar specialization
        varchar license_number UK
        varchar status
    }
    APPOINTMENTS {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        timestamptz start_time
        timestamptz end_time
        varchar status
        int priority_number
        text reason
    }
    APPOINTMENT_HISTORY {
        uuid id PK
        uuid appointment_id FK
        varchar old_status
        varchar new_status
        uuid changed_by FK
        text change_reason
    }
    DOCTOR_AVAILABILITY {
        uuid id PK
        uuid doctor_id FK
        timestamptz start_time
        timestamptz end_time
        varchar type
        varchar status
    }
    CONSULTATIONS {
        uuid id PK
        uuid appointment_id FK
        uuid patient_id FK
        uuid doctor_id FK
        text notes_encrypted
        text diagnosis_encrypted
        varchar status
    }
    PRESCRIPTIONS {
        uuid id PK
        uuid consultation_id FK
        uuid patient_id FK
        uuid doctor_id FK
        jsonb medications_encrypted
        text pdf_s3_key
    }
    MEDICAL_RECORDS {
        uuid id PK
        uuid patient_id FK
        varchar record_type
        varchar title
        int current_version
    }
    DOCUMENTS {
        uuid id PK
        uuid medical_record_id FK
        int version
        text s3_key
        char checksum_sha256
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        varchar type
        varchar channel
        varchar status
    }
    RESCHEDULE_HISTORY {
        uuid id PK
        uuid appointment_id FK
        timestamptz old_start_time
        timestamptz new_start_time
        varchar patient_response
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_user_id FK
        varchar action
        varchar resource_type
        uuid resource_id
    }
```

## 5. Database Schema

Use PostgreSQL 15+ with UUIDv7 where possible, `TIMESTAMPTZ` for all timestamps, and row-level encryption for sensitive clinical fields when regulatory requirements demand it. All tables include `created_at` and `updated_at` unless explicitly append-only.

### `roles`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK | Role identifier |
| `name` | VARCHAR(50) | UK | `PATIENT`, `DOCTOR`, `SUPERVISOR`, `ADMIN` |
| `description` | TEXT |  | Human-readable description |
| `created_at` | TIMESTAMPTZ |  | Creation time |

Indexes:

- `UNIQUE(name)` for fast role lookup during auth and RBAC checks.

Relationships:

- One role has many users.

### `users`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK | User account ID |
| `role_id` | UUID | FK `roles(id)` | Current primary role |
| `email` | VARCHAR(255) | UK | Lowercase normalized |
| `password_hash` | TEXT |  | bcrypt or Argon2id hash |
| `phone` | VARCHAR(30) |  | E.164 format |
| `status` | VARCHAR(30) |  | `ACTIVE`, `LOCKED`, `DISABLED`, `PENDING_VERIFICATION` |
| `email_verified` | BOOLEAN |  | Default false |
| `mfa_enabled` | BOOLEAN |  | MFA-ready |
| `last_login_at` | TIMESTAMPTZ |  | Nullable |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `UNIQUE(email)` prevents duplicate accounts and accelerates login.
- `(role_id, status)` supports admin user management and access filtering.
- `(created_at)` supports growth analytics and account reports.

Relationships:

- One user has zero or one patient profile.
- One user has zero or one doctor profile.
- One user receives many notifications and may create many audit logs.

### `patients`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK | Patient profile ID |
| `user_id` | UUID | FK `users(id)`, UK | One-to-one user profile |
| `first_name` | VARCHAR(100) |  |  |
| `last_name` | VARCHAR(100) |  |  |
| `date_of_birth` | DATE |  |  |
| `gender` | VARCHAR(30) |  | Configurable values |
| `address` | JSONB |  | Structured address |
| `emergency_contact` | VARCHAR(50) |  |  |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `UNIQUE(user_id)` enforces one patient profile per user.
- `(last_name, first_name)` supports admin search.
- GIN index on `address` supports region/city filtering.

Relationships:

- One patient has many appointments, medical records, consultations, and prescriptions.

### `doctors`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK | Doctor profile ID |
| `user_id` | UUID | FK `users(id)`, UK | One-to-one user profile |
| `first_name` | VARCHAR(100) |  |  |
| `last_name` | VARCHAR(100) |  |  |
| `specialization` | VARCHAR(120) |  | Searchable |
| `license_number` | VARCHAR(80) | UK | Required for real clinic deployments |
| `status` | VARCHAR(30) |  | `ACTIVE`, `INACTIVE`, `ON_LEAVE`, `SUSPENDED` |
| `consultation_duration_minutes` | INT |  | Default slot length |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `UNIQUE(user_id)` enforces one doctor profile per user.
- `UNIQUE(license_number)` prevents duplicate provider identity.
- `(specialization, status)` supports patient doctor search.

Relationships:

- One doctor has many availability slots, appointments, consultations, and prescriptions.

### `appointments`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK | Appointment ID |
| `patient_id` | UUID | FK `patients(id)` |  |
| `doctor_id` | UUID | FK `doctors(id)` |  |
| `start_time` | TIMESTAMPTZ |  | UTC |
| `end_time` | TIMESTAMPTZ |  | UTC |
| `status` | VARCHAR(40) |  | `PENDING`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `NO_SHOW`, `AWAITING_PATIENT_CONFIRMATION` |
| `priority_number` | INT |  | Queue order for booking/reschedule |
| `reason` | TEXT |  | Visit reason |
| `idempotency_key` | VARCHAR(120) |  | Optional client retry protection |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `(doctor_id, start_time, status)` supports doctor schedule views and conflict checks.
- `(patient_id, start_time DESC)` supports patient upcoming/history views.
- `(status, start_time)` supports reminder and operations jobs.
- `UNIQUE(doctor_id, start_time, end_time) WHERE status IN ('PENDING','CONFIRMED','AWAITING_PATIENT_CONFIRMATION')` prevents double booking.
- `UNIQUE(patient_id, idempotency_key) WHERE idempotency_key IS NOT NULL` makes booking retries safe.

Relationships:

- Many appointments belong to one patient and one doctor.
- One appointment has many history records and zero or one consultation.

### `appointment_history`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `appointment_id` | UUID | FK `appointments(id)` |  |
| `old_status` | VARCHAR(40) |  | Nullable for create |
| `new_status` | VARCHAR(40) |  |  |
| `changed_by` | UUID | FK `users(id)` | User or system actor |
| `change_reason` | TEXT |  |  |
| `metadata` | JSONB |  | Redacted metadata |
| `changed_at` | TIMESTAMPTZ |  | Append-only timestamp |

Indexes:

- `(appointment_id, changed_at)` supports timeline retrieval.
- `(changed_at)` supports audits and batch reporting.

Relationships:

- Many history records belong to one appointment.

### `doctor_availability`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `doctor_id` | UUID | FK `doctors(id)` |  |
| `start_time` | TIMESTAMPTZ |  |  |
| `end_time` | TIMESTAMPTZ |  |  |
| `type` | VARCHAR(30) |  | `AVAILABLE`, `BLOCKED`, `LEAVE`, `EMERGENCY` |
| `status` | VARCHAR(30) |  | `ACTIVE`, `CANCELLED` |
| `reason` | TEXT |  | Required for unavailability |
| `created_by` | UUID | FK `users(id)` | Doctor/admin/system |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `(doctor_id, start_time, end_time)` supports availability lookup.
- `(type, status, start_time)` supports unavailable-window detection.
- GiST exclusion constraint on active availability ranges can prevent overlapping contradictory slots.

Relationships:

- Many availability records belong to one doctor.

### `consultations`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `appointment_id` | UUID | FK `appointments(id)`, UK | One consultation per appointment |
| `patient_id` | UUID | FK `patients(id)` | Denormalized for fast timeline |
| `doctor_id` | UUID | FK `doctors(id)` | Denormalized for doctor history |
| `notes_encrypted` | TEXT |  | Encrypted clinical notes |
| `diagnosis_encrypted` | TEXT |  | Encrypted diagnosis |
| `status` | VARCHAR(30) |  | `OPEN`, `COMPLETED`, `AMENDED` |
| `completed_at` | TIMESTAMPTZ |  | Nullable |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `UNIQUE(appointment_id)` prevents duplicate consultations.
- `(patient_id, created_at DESC)` supports medical history.
- `(doctor_id, created_at DESC)` supports doctor history.

Relationships:

- One consultation belongs to one appointment, patient, and doctor.
- One consultation can have many prescriptions.

### `prescriptions`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `consultation_id` | UUID | FK `consultations(id)` |  |
| `patient_id` | UUID | FK `patients(id)` |  |
| `doctor_id` | UUID | FK `doctors(id)` |  |
| `medications_encrypted` | JSONB |  | Encrypted medication payload or app-layer encrypted JSON |
| `instructions_encrypted` | TEXT |  |  |
| `pdf_s3_key` | TEXT |  | Private S3 key |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `(consultation_id)` supports consultation view.
- `(patient_id, created_at DESC)` supports patient prescription list.
- `(doctor_id, created_at DESC)` supports doctor prescription history.

Relationships:

- Many prescriptions can belong to one consultation.

### `medical_records`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `patient_id` | UUID | FK `patients(id)` | Owner |
| `record_type` | VARCHAR(50) |  | `REPORT`, `SCAN`, `PRESCRIPTION`, `HISTORY`, `LAB_RESULT` |
| `title` | VARCHAR(255) |  |  |
| `current_version` | INT |  | Latest document version |
| `sensitivity_level` | VARCHAR(30) |  | `NORMAL`, `SENSITIVE`, `RESTRICTED` |
| `created_at` | TIMESTAMPTZ |  |  |
| `updated_at` | TIMESTAMPTZ |  |  |

Indexes:

- `(patient_id, record_type, created_at DESC)` supports patient medical history filtering.
- `(created_at)` supports retention and lifecycle workflows.

Relationships:

- One medical record has many document versions.

### `documents`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `medical_record_id` | UUID | FK `medical_records(id)` |  |
| `version` | INT |  | Monotonic per record |
| `s3_key` | TEXT |  | Private object key |
| `file_name` | VARCHAR(255) |  | Original sanitized file name |
| `content_type` | VARCHAR(120) |  | Allowlisted MIME type |
| `size_bytes` | BIGINT |  | File size |
| `checksum_sha256` | CHAR(64) |  | Integrity verification |
| `encryption_key_ref` | TEXT |  | KMS key reference |
| `malware_scan_status` | VARCHAR(30) |  | `PENDING`, `CLEAN`, `INFECTED`, `FAILED` |
| `uploaded_by` | UUID | FK `users(id)` |  |
| `uploaded_at` | TIMESTAMPTZ |  |  |

Indexes:

- `UNIQUE(medical_record_id, version)` enforces version history.
- `(uploaded_at)` supports lifecycle and audit queries.
- `(checksum_sha256)` supports deduplication and integrity checks.

Relationships:

- Many documents belong to one medical record.

### `notifications`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `user_id` | UUID | FK `users(id)` | Recipient |
| `type` | VARCHAR(80) |  | Business trigger |
| `channel` | VARCHAR(20) |  | `EMAIL`, `SMS`, `PUSH` |
| `status` | VARCHAR(30) |  | `QUEUED`, `SENT`, `FAILED`, `RETRYING` |
| `payload` | JSONB |  | Template variables, PHI-minimized |
| `provider_message_id` | VARCHAR(255) |  | Nullable |
| `sent_at` | TIMESTAMPTZ |  | Nullable |
| `created_at` | TIMESTAMPTZ |  |  |

Indexes:

- `(user_id, created_at DESC)` supports user notification inbox.
- `(status, created_at)` supports retry workers.

Relationships:

- Many notifications belong to one user.

### `reschedule_history`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `appointment_id` | UUID | FK `appointments(id)` |  |
| `old_doctor_id` | UUID | FK `doctors(id)` |  |
| `new_doctor_id` | UUID | FK `doctors(id)` | Usually same doctor unless replacement allowed |
| `old_start_time` | TIMESTAMPTZ |  |  |
| `old_end_time` | TIMESTAMPTZ |  |  |
| `new_start_time` | TIMESTAMPTZ |  |  |
| `new_end_time` | TIMESTAMPTZ |  |  |
| `reason` | TEXT |  | Required |
| `patient_response` | VARCHAR(30) |  | `PENDING`, `ACCEPTED`, `REJECTED`, `EXPIRED` |
| `initiated_by` | UUID | FK `users(id)` | Supervisor/admin/system |
| `batch_id` | UUID |  | Groups bulk reschedules |
| `created_at` | TIMESTAMPTZ |  |  |

Indexes:

- `(appointment_id, created_at DESC)` supports appointment timeline.
- `(batch_id)` supports batch status.
- `(patient_response, created_at)` supports reminder/expiry jobs.

Relationships:

- Many reschedule history records can belong to one appointment.

### `audit_logs`

| Column | Type | Key | Notes |
|---|---|---|---|
| `id` | UUID | PK |  |
| `actor_user_id` | UUID | FK `users(id)` nullable | Null for trusted system actor |
| `action` | VARCHAR(120) |  | Example: `MEDICAL_RECORD_DOWNLOADED` |
| `resource_type` | VARCHAR(120) |  |  |
| `resource_id` | UUID |  |  |
| `ip_address` | INET |  |  |
| `user_agent` | TEXT |  |  |
| `correlation_id` | UUID |  | Request trace |
| `metadata` | JSONB |  | Redacted |
| `created_at` | TIMESTAMPTZ |  | Append-only |

Indexes:

- `(actor_user_id, created_at DESC)` supports security investigations.
- `(resource_type, resource_id, created_at DESC)` supports PHI access review.
- `(correlation_id)` supports distributed trace correlation.
- BRIN on `created_at` supports large append-only audit tables.

Relationships:

- Audit records reference actor users and resources logically.

## 6. API Architecture

### API Flow Diagram

```mermaid
sequenceDiagram
    participant Client
    participant Gateway as API Gateway
    participant Auth as Auth Service
    participant Service as Domain Service
    participant DB as PostgreSQL
    participant Broker as RabbitMQ/Kafka
    participant Audit as Audit Service

    Client->>Gateway: HTTPS REST request
    Gateway->>Gateway: Rate limit, request ID, DTO validation
    Gateway->>Auth: Validate JWT and permissions
    Auth-->>Gateway: Principal + scopes
    Gateway->>Service: Forward sanitized request
    Service->>DB: Transactional read/write
    Service->>Broker: Publish domain event through outbox
    Broker->>Audit: Consume event and write audit log
    Service-->>Gateway: Domain response
    Gateway-->>Client: JSON response with correlationId
```

### Common API Standards

- Base path: `/api/v1`
- Auth: `Authorization: Bearer <jwt>`
- Required headers for mutating endpoints: `Idempotency-Key` for booking, upload intent, and reschedule execution.
- Standard error shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": [
      {
        "field": "startTime",
        "reason": "Must be an ISO-8601 UTC timestamp"
      }
    ]
  },
  "correlationId": "uuid"
}
```

### Authentication APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/auth/register` | Patient registration | `201`, `400`, `409`, `422`, `429` |
| `POST` | `/auth/login` | Login and token issue | `200`, `400`, `401`, `403`, `423`, `429` |
| `POST` | `/auth/refresh` | Rotate refresh token | `200`, `401`, `409`, `429` |
| `POST` | `/auth/logout` | Revoke refresh token | `204`, `401` |
| `POST` | `/auth/forgot-password` | Start reset | `202`, `429` |
| `POST` | `/auth/reset-password` | Complete reset | `200`, `400`, `401`, `422` |
| `POST` | `/auth/verify-email` | Verify email | `200`, `400`, `409` |

`POST /auth/register`

Request:

```json
{
  "email": "patient@example.com",
  "password": "StrongPassword!123",
  "phone": "+15551234567",
  "firstName": "Asha",
  "lastName": "Rao",
  "dateOfBirth": "1990-02-18",
  "gender": "FEMALE"
}
```

Response:

```json
{
  "userId": "uuid",
  "patientId": "uuid",
  "emailVerificationRequired": true
}
```

Validation:

- `email` must be valid and normalized.
- `password` minimum 12 characters, mixed character classes, not in breached-password list.
- `phone` must be E.164 if present.
- `firstName` and `lastName` length 1-100.

`POST /auth/login`

Request:

```json
{
  "email": "patient@example.com",
  "password": "StrongPassword!123"
}
```

Response:

```json
{
  "accessToken": "jwt",
  "refreshToken": "opaque-token",
  "expiresInSeconds": 900,
  "user": {
    "id": "uuid",
    "role": "PATIENT"
  }
}
```

Validation:

- Rate limit per IP, account, and device fingerprint.
- Return generic authentication failure messages.

### Appointment APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/appointments` | Book appointment | `201`, `400`, `401`, `403`, `409`, `422` |
| `GET` | `/appointments/{id}` | Get appointment | `200`, `401`, `403`, `404` |
| `GET` | `/appointments` | Search/list appointments | `200`, `401`, `403` |
| `PATCH` | `/appointments/{id}/cancel` | Cancel appointment | `200`, `400`, `401`, `403`, `404`, `409` |
| `PATCH` | `/appointments/{id}/complete` | Mark completed after consultation | `200`, `401`, `403`, `404`, `409` |

`POST /appointments`

Request:

```json
{
  "doctorId": "uuid",
  "startTime": "2026-07-01T09:30:00Z",
  "reason": "Follow-up consultation"
}
```

Response:

```json
{
  "appointmentId": "uuid",
  "patientId": "uuid",
  "doctorId": "uuid",
  "startTime": "2026-07-01T09:30:00Z",
  "endTime": "2026-07-01T10:00:00Z",
  "status": "CONFIRMED",
  "priorityNumber": 42
}
```

Validation:

- Doctor must be active.
- Patient must be active.
- Start time must be in the future.
- Slot must be inside active availability.
- Slot must not overlap leave, block, emergency unavailability, or active appointments.
- `reason` max length 1000.
- `Idempotency-Key` recommended.

### Availability APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `GET` | `/doctors/{doctorId}/availability` | View slots | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/availability` | Create availability | `201`, `400`, `401`, `403`, `409`, `422` |
| `POST` | `/availability/unavailable` | Mark leave/block/emergency | `202`, `400`, `401`, `403`, `409` |
| `PATCH` | `/availability/{id}` | Update availability | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/availability/{id}` | Cancel availability | `204`, `401`, `403`, `404` |

`POST /availability/unavailable`

Request:

```json
{
  "doctorId": "uuid",
  "startTime": "2026-07-01T00:00:00Z",
  "endTime": "2026-07-03T23:59:59Z",
  "type": "EMERGENCY",
  "reason": "Doctor illness"
}
```

Response:

```json
{
  "unavailabilityId": "uuid",
  "affectedAppointments": 18,
  "reschedulerPreviewAvailable": true
}
```

Validation:

- Type must be `BLOCKED`, `LEAVE`, or `EMERGENCY`.
- Reason required for unavailability.
- End time must be after start time.
- Actor must be doctor owner, supervisor, or admin.

### Consultation APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/consultations` | Create/complete consultation | `201`, `400`, `401`, `403`, `404`, `409` |
| `GET` | `/consultations/{id}` | View consultation | `200`, `401`, `403`, `404` |
| `PATCH` | `/consultations/{id}` | Amend consultation | `200`, `400`, `401`, `403`, `404`, `409` |

`POST /consultations`

Request:

```json
{
  "appointmentId": "uuid",
  "notes": "Patient reports reduced symptoms.",
  "diagnosis": "Improving hypertension",
  "status": "COMPLETED"
}
```

Response:

```json
{
  "consultationId": "uuid",
  "appointmentId": "uuid",
  "status": "COMPLETED"
}
```

Validation:

- Doctor must own the appointment.
- Appointment must be confirmed and within allowed consultation window.
- Notes and diagnosis are encrypted before persistence.
- Amendments create audit logs.

### Prescription APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/prescriptions` | Generate prescription | `201`, `400`, `401`, `403`, `404`, `409` |
| `GET` | `/prescriptions/{id}` | View prescription | `200`, `401`, `403`, `404` |
| `GET` | `/prescriptions/{id}/pdf` | Get signed PDF URL | `200`, `401`, `403`, `404` |

`POST /prescriptions`

Request:

```json
{
  "consultationId": "uuid",
  "medications": [
    {
      "name": "Amlodipine",
      "dosage": "5mg",
      "frequency": "Once daily",
      "durationDays": 30
    }
  ],
  "instructions": "Take after breakfast"
}
```

Response:

```json
{
  "prescriptionId": "uuid",
  "pdfDownloadUrl": "https://signed-url",
  "expiresInSeconds": 300
}
```

Validation:

- Consultation must be completed or clinically open.
- Doctor must own the consultation.
- Medication names and dosage fields have length and character allowlists.
- PDF URL must be short lived.

### Medical Record APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/medical-records/upload-intent` | Create signed upload URL | `201`, `400`, `401`, `403`, `413`, `422` |
| `POST` | `/medical-records/{id}/versions` | Upload new version intent | `201`, `400`, `401`, `403`, `404` |
| `GET` | `/medical-records` | List accessible records | `200`, `401`, `403` |
| `GET` | `/medical-records/{id}` | Get metadata | `200`, `401`, `403`, `404` |
| `GET` | `/medical-records/{id}/download` | Get signed download URL | `200`, `401`, `403`, `404`, `423` |
| `DELETE` | `/medical-records/{id}` | Soft delete if policy allows | `204`, `401`, `403`, `404`, `409` |

`POST /medical-records/upload-intent`

Request:

```json
{
  "patientId": "uuid",
  "recordType": "REPORT",
  "title": "Blood Test Report",
  "fileName": "blood-test.pdf",
  "contentType": "application/pdf",
  "sizeBytes": 450000
}
```

Response:

```json
{
  "medicalRecordId": "uuid",
  "documentId": "uuid",
  "version": 1,
  "uploadUrl": "https://signed-put-url",
  "requiredHeaders": {
    "Content-Type": "application/pdf",
    "x-amz-server-side-encryption": "aws:kms"
  },
  "expiresInSeconds": 300
}
```

Validation:

- File size below configured limit.
- MIME type allowlisted.
- File name sanitized.
- Patient can upload only to own record unless doctor/admin has explicit access.
- Download blocked until malware scan status is `CLEAN`.

### Admin APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/admin/doctors` | Create doctor account/profile | `201`, `400`, `401`, `403`, `409`, `422` |
| `PATCH` | `/admin/doctors/{id}` | Update doctor | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/admin/doctors/{id}` | Deactivate doctor | `204`, `401`, `403`, `404`, `409` |
| `GET` | `/admin/appointments` | Operational appointment search | `200`, `401`, `403` |
| `GET` | `/admin/dashboard` | Operational dashboard | `200`, `401`, `403` |
| `GET` | `/admin/audit-logs` | Audit search | `200`, `401`, `403` |

`POST /admin/doctors`

Request:

```json
{
  "email": "doctor@example.com",
  "firstName": "Meera",
  "lastName": "Singh",
  "specialization": "Cardiology",
  "licenseNumber": "MED-12345",
  "consultationDurationMinutes": 30
}
```

Response:

```json
{
  "userId": "uuid",
  "doctorId": "uuid",
  "status": "ACTIVE"
}
```

Validation:

- Only supervisor/admin can call; deletion restricted to admin.
- License number unique.
- Email unique.
- Doctor profile changes are audit logged.

### Rescheduler APIs

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/rescheduler/preview` | Generate reschedule plan | `200`, `400`, `401`, `403`, `404`, `409` |
| `POST` | `/rescheduler/execute` | Execute approved plan | `202`, `400`, `401`, `403`, `404`, `409` |
| `GET` | `/rescheduler/batches/{batchId}` | Batch status | `200`, `401`, `403`, `404` |
| `POST` | `/rescheduler/{rescheduleId}/response` | Patient accept/reject | `200`, `400`, `401`, `403`, `404`, `409` |

`POST /rescheduler/preview`

Request:

```json
{
  "doctorId": "uuid",
  "affectedStartTime": "2026-07-01T00:00:00Z",
  "affectedEndTime": "2026-07-03T23:59:59Z",
  "preferredStartTime": "2026-07-04T09:00:00Z",
  "sameDoctorOnly": true,
  "reason": "Doctor illness"
}
```

Response:

```json
{
  "planId": "uuid",
  "affectedAppointments": 18,
  "suggestions": [
    {
      "appointmentId": "uuid",
      "priorityNumber": 1,
      "oldStartTime": "2026-07-01T09:00:00Z",
      "newDoctorId": "uuid",
      "newStartTime": "2026-07-04T09:00:00Z"
    }
  ],
  "unresolved": []
}
```

Validation:

- Supervisor/admin only.
- Reason required.
- Affected interval must be valid.
- Preview plan expires after a short TTL to prevent stale execution.

## 7. Appointment Rescheduler Engine

### Backend Workflow

```mermaid
flowchart TD
    A[Doctor unavailable event or supervisor action] --> B[Create unavailable window]
    B --> C[Find affected active appointments]
    C --> D[Order by priority_number, start_time, created_at]
    D --> E[Load candidate availability slots]
    E --> F[Remove occupied, blocked, leave, emergency, and invalid slots]
    F --> G[Build priority-preserving reschedule plan]
    G --> H{All appointments mapped?}
    H -- No --> I[Return partial plan with unresolved appointments]
    H -- Yes --> J[Supervisor approves execution]
    I --> J
    J --> K[Acquire Redis slot locks]
    K --> L[Begin DB transaction]
    L --> M[Re-check conflicts using partial unique index]
    M --> N{Conflict found?}
    N -- Yes --> O[Rollback transaction and release locks]
    O --> P[Recompute plan]
    N -- No --> Q[Update appointments]
    Q --> R[Insert appointment history]
    R --> S[Insert reschedule history]
    S --> T[Commit transaction]
    T --> U[Publish AppointmentRescheduled]
    U --> V[Notify patients]
    V --> W[Write audit logs]
```

### Sequence Diagram

```mermaid
sequenceDiagram
    participant Admin as Supervisor/Admin
    participant Gateway
    participant Rescheduler
    participant Availability
    participant Appointment
    participant Redis
    participant DB as PostgreSQL
    participant Broker as RabbitMQ/Kafka
    participant Notify as Notification Service
    participant Audit as Audit Service

    Admin->>Gateway: POST /rescheduler/preview
    Gateway->>Rescheduler: Validate request and permissions
    Rescheduler->>Appointment: Query affected appointments
    Appointment->>DB: SELECT active overlapping appointments
    Rescheduler->>Availability: Query candidate slots
    Availability->>DB: SELECT available slots excluding blocks
    Rescheduler-->>Gateway: Priority-preserving plan

    Admin->>Gateway: POST /rescheduler/execute
    Gateway->>Rescheduler: Execute planId
    Rescheduler->>Redis: Lock target slots with TTL
    Rescheduler->>DB: BEGIN
    Rescheduler->>DB: Re-check slots and unique constraints
    Rescheduler->>DB: Update appointments
    Rescheduler->>DB: Insert appointment_history
    Rescheduler->>DB: Insert reschedule_history
    Rescheduler->>DB: COMMIT
    Rescheduler->>Broker: Publish AppointmentRescheduled
    Broker->>Notify: Send patient notifications
    Broker->>Audit: Persist audit trail
```

### Conflict Detection

- Check appointment overlap using doctor ID and time range.
- Check unavailable windows using range overlap.
- Check candidate slot duration equals doctor consultation duration.
- Check patient does not have another active appointment at the same time.
- Enforce final consistency using PostgreSQL partial unique indexes.

### Priority Queue Management

Priority order:

1. Existing `priority_number`.
2. Original appointment start time.
3. Original booking creation time.
4. Stable appointment UUID as deterministic tie breaker.

Implementation options:

- In memory for small affected batches.
- Redis sorted set for large batches.
- PostgreSQL ordered cursor for very large reschedule windows.

### Alternative Slot Finder

Candidate slot scoring:

- Same doctor preferred unless replacement doctor is allowed.
- Earliest valid time after `preferredStartTime`.
- Same time of day preferred.
- Same specialization required for replacement doctors.
- Avoid slots outside clinic operating hours.

### Transaction Management and Rollback

- Preview is non-mutating and creates an expiring plan.
- Execute is transactional per batch or chunk.
- If a chunk fails, rollback that chunk and mark batch `PARTIAL_FAILED`.
- All mutations are idempotent using `plan_id` and `batch_id`.
- Publish events only after commit through transactional outbox.

### Double Booking Prevention

- Redis distributed locks prevent common concurrent contention.
- PostgreSQL partial unique indexes provide authoritative protection.
- Repeat conflict validation inside transaction.
- Retry on serialization failures with bounded backoff.

## 8. Event-Driven Architecture

```mermaid
flowchart LR
    Auth[Auth Service] --> Broker[(RabbitMQ/Kafka)]
    Appointment[Appointment Service] --> Broker
    Availability[Availability Service] --> Broker
    Consultation[Consultation Service] --> Broker
    Prescription[Prescription Service] --> Broker
    Records[Medical Record Service] --> Broker
    Rescheduler[Rescheduler Service] --> Broker

    Broker --> Notification[Notification Service]
    Broker --> Audit[Audit Service]
    Broker --> Analytics[Analytics Service]
    Broker --> Rescheduler

    Notification --> Providers[Email / SMS / Push]
    Audit --> AuditDB[(Audit Logs)]
    Analytics --> ReadModels[(Analytics Read Models)]
```

| Event | Publisher | Consumers | Purpose |
|---|---|---|---|
| `AppointmentBooked` | Appointment Service | Notification, Audit, Analytics | Confirm appointment and update metrics |
| `AppointmentCancelled` | Appointment Service | Notification, Audit, Analytics | Notify cancellation and update cancellation rate |
| `AppointmentCompleted` | Appointment/Consultation Service | Analytics, Audit | Track visits and doctor utilization |
| `DoctorUnavailable` | Availability Service | Rescheduler, Notification, Audit | Trigger affected appointment detection |
| `AppointmentRescheduled` | Rescheduler Service | Notification, Audit, Analytics | Notify patients and preserve history |
| `PrescriptionGenerated` | Prescription Service | Notification, Audit, Analytics | Alert patient and audit clinical output |
| `DocumentUploaded` | Medical Record Service | Notification, Audit, Analytics, malware scan workflow | Track PHI document upload |

Event envelope:

```json
{
  "eventId": "uuid",
  "eventType": "AppointmentBooked",
  "version": 1,
  "occurredAt": "2026-07-01T09:30:00Z",
  "correlationId": "uuid",
  "actorUserId": "uuid",
  "payload": {}
}
```

Production patterns:

- Use outbox table for guaranteed publication.
- Use idempotent consumers keyed by `eventId`.
- Use DLQs for poison events.
- Use schema versioning.
- Redact PHI from events unless the consumer has a clinical need.

## 9. Security Architecture

```mermaid
flowchart TB
    Client --> TLS[HTTPS TLS 1.2+]
    TLS --> WAF[AWS WAF]
    WAF --> Gateway[API Gateway]
    Gateway --> RateLimit[Rate Limiting]
    Gateway --> JWT[JWT Validation]
    JWT --> RBAC[RBAC and Resource Ownership Checks]
    RBAC --> Sanitization[Input Validation and Sanitization]
    Sanitization --> Service[Domain Service]
    Service --> DB[(PostgreSQL TLS + Encryption)]
    Service --> S3[(S3 SSE-KMS Private Buckets)]
    Service --> Audit[Audit Logging]
    Service --> Secrets[AWS Secrets Manager]
    Secrets --> KMS[AWS KMS]
```

Security controls:

- JWT access tokens expire quickly, typically 15 minutes.
- Refresh tokens are opaque, rotated, hashed at rest, and revocable.
- RBAC plus resource-level access checks. A doctor can access patient records only through an active or historical clinical relationship.
- bcrypt or Argon2id password hashing with managed cost tuning.
- Request validation through DTOs and schema constraints.
- Request sanitization for strings, filenames, and user-supplied text.
- SQL injection protection through parameterized ORM/query builder access.
- Strict CORS and CSRF protection for cookie-based browser flows.
- HTTPS at every external boundary; mTLS for service-to-service traffic where needed.
- S3 buckets block public access and require signed URLs.
- Documents encrypted using SSE-KMS and optionally client-side envelope encryption.
- Malware scanning before downloads are enabled.
- Audit every PHI access, document download, prescription view, admin action, and reschedule operation.
- Use break-glass admin access with mandatory reason and elevated audit logging.

## 10. AWS Deployment Diagram

```mermaid
flowchart TB
    User[Users] --> Route53[Route53]
    Route53 --> CloudFront[CloudFront]
    CloudFront --> WAF[AWS WAF]
    WAF --> ALB[Application Load Balancer]

    subgraph VPC[VPC - 3 Availability Zones]
        subgraph Public[Public Subnets]
            ALB
            NAT[NAT Gateways]
        end

        subgraph PrivateApp[Private App Subnets]
            EKS[EKS or ECS Cluster]
            GatewayPods[API Gateway Tasks/Pods]
            ServicePods[NestJS Service Tasks/Pods]
            WorkerPods[Async Worker Tasks/Pods]
        end

        subgraph PrivateData[Private Data Subnets]
            RDS[(RDS PostgreSQL Multi-AZ)]
            ReadReplicas[(RDS Read Replicas)]
            Redis[(ElastiCache Redis)]
            Broker[(Amazon MQ RabbitMQ or MSK Kafka)]
        end
    end

    ServicePods --> RDS
    ServicePods --> ReadReplicas
    ServicePods --> Redis
    ServicePods --> Broker
    ServicePods --> S3[(S3 + KMS)]
    ServicePods --> Secrets[Secrets Manager]
    ServicePods --> CloudWatch[CloudWatch]
    ServicePods --> OpenSearch[OpenSearch / ELK]
    ServicePods --> Prometheus[Prometheus]
    Prometheus --> Grafana[Grafana]
    EKS --> ECR[ECR]
```

Recommended AWS choices:

- EKS for complex microservice orchestration and Kubernetes-native tooling.
- ECS Fargate for simpler operations if the team does not need Kubernetes ecosystem depth.
- RDS PostgreSQL Multi-AZ for primary transactional storage.
- ElastiCache Redis cluster mode for cache, sessions if needed, rate limits, and locks.
- S3 private buckets with SSE-KMS for documents and prescription PDFs.
- CloudFront for public frontend assets and controlled document acceleration if allowed.
- Amazon MQ RabbitMQ or MSK Kafka depending on operational preference and event-streaming needs.
- Route53, ACM, WAF, ALB, Secrets Manager, KMS, CloudWatch, OpenSearch.

## 11. Deployment Architecture

- Each microservice is built as a separate Docker image.
- Images are pushed to ECR through GitHub Actions.
- Deployments use Helm or Terraform-managed ECS services.
- Environments are separated by AWS account: dev, staging, production.
- Production uses multi-AZ networking and private subnets for app and data layers.
- Database migrations run as controlled deployment jobs before service rollout.
- Rollouts use canary or blue/green deployment with automatic rollback on SLO failure.
- Services define readiness and liveness probes.
- Autoscaling uses CPU, memory, request rate, and queue depth.

CI/CD pipeline:

1. Install dependencies.
2. Lint and type check.
3. Unit tests.
4. Integration tests using PostgreSQL, Redis, and broker containers.
5. Build Docker images.
6. Dependency and image vulnerability scan.
7. Push images to ECR.
8. Deploy to staging.
9. Run smoke and contract tests.
10. Manual approval for production.
11. Canary rollout.
12. Post-deploy monitoring gate.

## 12. Scalability Architecture

Target scale:

- 100,000+ patients.
- 10,000+ doctors.
- 1,000,000+ appointments.

Patterns:

- Horizontal scaling for all stateless services.
- Redis cache for doctor search, availability windows, permission lookups, dashboards, and rate limiting.
- Redis locks for slot contention.
- PostgreSQL read replicas for search, dashboards, history, and analytics reads.
- Partition large tables:
  - `appointments` by month or quarter.
  - `audit_logs` by month.
  - `notifications` by month.
  - `appointment_history` by quarter or month.
- CDN for static assets and short-lived document delivery where allowed.
- Async workers for notifications, prescription PDF generation, audit ingestion, analytics, malware scan callbacks, and reminders.
- Backpressure through queue depth alerts and bounded retries.
- Database connection pooling through PgBouncer or RDS Proxy.

## 13. Observability

Metrics:

- API latency p50/p95/p99.
- Error rate by endpoint and service.
- Appointment booking conflict rate.
- Rescheduler preview and execution latency.
- Rescheduler partial failure count.
- Notification delivery success/failure.
- RabbitMQ/Kafka consumer lag.
- Redis lock acquisition failures.
- PostgreSQL query latency and connection pool saturation.

Logging:

- Structured JSON logs.
- Correlation ID and trace ID on every request.
- PHI redaction by default.
- Centralized ELK/OpenSearch ingestion.

Tracing:

- OpenTelemetry instrumentation for HTTP, database, Redis, broker publish/consume, and S3 calls.
- Trace propagation through event envelope.

Alerting:

- SLO breach alerts.
- High login failure rates.
- Sudden appointment conflict spikes.
- Notification provider outage.
- Database replication lag.
- DLQ growth.
- Medical-document malware scan failures.

## 14. Folder Structure

```text
smart-clinic-backend/
  apps/
    api-gateway/
      src/
        main.ts
        app.module.ts
        routes/
        guards/
        rate-limits/
        filters/
        interceptors/
    auth-service/
      src/
        auth/
        tokens/
        refresh-tokens/
        password-reset/
        email-verification/
    user-service/
      src/
        users/
        roles/
        permissions/
    patient-service/
      src/
        patients/
        dashboards/
    doctor-service/
      src/
        doctors/
        licensing/
    appointment-service/
      src/
        appointments/
        booking/
        cancellation/
        state-machine/
        history/
    availability-service/
      src/
        availability/
        unavailable-windows/
        slot-finder/
    consultation-service/
      src/
        consultations/
        clinical-access/
    prescription-service/
      src/
        prescriptions/
        pdf-generation/
        templates/
    medical-record-service/
      src/
        records/
        documents/
        signed-urls/
        malware-scan/
    notification-service/
      src/
        notifications/
        templates/
        channels/
          email/
          sms/
          push/
        retry/
    rescheduler-service/
      src/
        preview/
        execution/
        priority-queue/
        slot-scoring/
        patient-response/
    audit-service/
      src/
        audit/
        consumers/
    analytics-service/
      src/
        consumers/
        read-models/
        dashboards/
  libs/
    common/
      src/
        dto/
        errors/
        guards/
        decorators/
        interceptors/
        validation/
        logging/
        tracing/
    database/
      src/
        migrations/
        repositories/
        transaction/
    messaging/
      src/
        events/
        rabbitmq/
        kafka/
        outbox/
        idempotency/
    security/
      src/
        crypto/
        rbac/
        sanitization/
        signed-urls/
    testing/
      src/
        fixtures/
        test-containers/
  infra/
    docker/
    helm/
    terraform/
    k8s/
  docs/
    architecture/
    api/
  .github/
    workflows/
```

## 15. Production Readiness Recommendations

- Use explicit appointment and reschedule state machines.
- Use transactional outbox for every domain event published after database mutations.
- Use idempotency keys for all critical mutating APIs.
- Keep PHI out of logs, metrics labels, traces, and event payloads unless strictly required.
- Enforce resource-level authorization, not just role-level authorization.
- Require audit reasons for supervisor/admin rescheduling and break-glass medical-record access.
- Run regular restore drills for RDS and S3.
- Define SLOs for booking, login, medical record access, and notification delivery.
- Add contract tests between services and event consumers.
- Use chaos testing for broker outage, Redis outage, notification provider failure, and database failover.
- Maintain a data retention and deletion policy aligned with hospital and regional healthcare requirements.
- Build operational runbooks for failed reschedule batches, DLQ replay, suspicious PHI access, and notification outages.
- Use separate AWS accounts and KMS keys per environment.
- Add automated security scans in CI and periodic penetration tests before hospital onboarding.

