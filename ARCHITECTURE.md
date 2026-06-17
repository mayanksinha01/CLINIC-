# Smart Clinic Appointment & Medical Record Management System

Production-grade backend architecture for a large-scale healthcare appointment, consultation, prescription, medical-record, notification, and automated rescheduling platform.

## 1. Architecture Goals

- Support 100,000+ patients, 10,000+ doctors, and 1M+ appointments.
- Protect clinical data with strong authentication, authorization, encryption, auditing, and least-privilege access.
- Use microservices with independently deployable NestJS services.
- Avoid double booking under high concurrency.
- Preserve appointment priority during doctor unavailability and rescheduling.
- Provide traceable medical-record access and immutable audit history.
- Support email, SMS, and push notifications through event-driven workflows.
- Scale horizontally on AWS Kubernetes infrastructure.

## 2. Core Domain Roles

| Role | Main Capabilities |
|---|---|
| Patient | Signup, login, verify email, manage profile, book/cancel appointments, upload/download records, view consultations and prescriptions, receive notifications |
| Doctor | Login, manage schedule, block dates, view appointments, access patient records, add consultation notes, upload/generate prescriptions |
| Supervisor/Admin | Manage doctors, availability, appointments, rescheduling, statistics, operational monitoring, audit review |

## 3. High-Level System Architecture Diagram

```mermaid
flowchart TB
    Client[Web / Mobile Clients] --> CDN[CloudFront CDN]
    CDN --> WAF[AWS WAF]
    WAF --> ALB[Application Load Balancer]
    ALB --> APIGW[API Gateway - NestJS]

    APIGW --> Auth[Authentication Service]
    APIGW --> User[User Management Service]
    APIGW --> Appt[Appointment Service]
    APIGW --> Avail[Doctor Availability Service]
    APIGW --> Consult[Consultation Service]
    APIGW --> Records[Medical Records Service]
    APIGW --> Rx[Prescription Service]
    APIGW --> Admin[Admin/Supervisor APIs]

    Appt <--> Redis[(Redis Cache / Locks)]
    Avail <--> Redis
    Auth --> Pg[(PostgreSQL Primary)]
    User --> Pg
    Appt --> Pg
    Avail --> Pg
    Consult --> Pg
    Records --> Pg
    Rx --> Pg

    Pg --> PgReplica[(Read Replicas)]

    Records --> S3[(AWS S3 Encrypted Documents)]
    Rx --> S3

    Appt --> MQ[RabbitMQ]
    Avail --> MQ
    Consult --> MQ
    Records --> MQ
    Rx --> MQ
    MQ --> Notify[Notification Service]
    MQ --> Rescheduler[Rescheduler Service]
    MQ --> Audit[Audit & Logging Service]
    MQ --> Analytics[Analytics Service]

    Notify --> Email[SES / Email Provider]
    Notify --> SMS[SNS / SMS Provider]
    Notify --> Push[FCM / APNs]

    Audit --> ELK[ELK Stack]
    Analytics --> Warehouse[(Analytics DB / Materialized Views)]
    Services[All Services] --> Prom[Prometheus]
    Prom --> Grafana[Grafana]
```

## 4. Microservices Architecture

| Service | Responsibility | Database Ownership | Key Events |
|---|---|---|---|
| API Gateway | Routing, request validation, rate limits, auth guard, correlation IDs | None | None |
| Authentication Service | Signup, login, refresh tokens, password reset, email verification, MFA-ready hooks | `users`, `roles`, `permissions`, refresh token tables | `user.registered`, `user.email_verified`, `auth.login_failed` |
| User Management Service | Patient, doctor, admin profiles and relationship data | `patients`, `doctors` | `doctor.created`, `patient.updated` |
| Appointment Service | Booking, cancellation, appointment state machine, appointment history | `appointments`, `appointment_history` | `appointment.booked`, `appointment.cancelled`, `appointment.completed` |
| Doctor Availability Service | Slots, leave days, block dates, emergency unavailability | `doctor_availability` | `doctor.unavailable`, `availability.changed` |
| Consultation Service | Consultation lifecycle, clinical notes, patient encounter summary | `consultations` | `consultation.completed` |
| Medical Records Service | Upload metadata, document versioning, access authorization, signed URLs | `medical_records`, `uploaded_documents` | `record.uploaded`, `record.accessed` |
| Prescription Service | Prescription data, PDF generation, prescription document storage | `prescriptions` | `prescription.created`, `prescription.uploaded` |
| Notification Service | Email, SMS, push, templates, delivery tracking | `notifications` | `notification.sent`, `notification.failed` |
| Rescheduler Service | Slot suggestion, affected-patient identification, queue-preserving reschedule workflows | `reschedule_history` | `appointment.rescheduled`, `reschedule.proposed` |
| Audit & Logging Service | Immutable audit records, security trails, clinical access logs | `audit_logs` | Consumes all domain events |
| Analytics Service | Operational metrics, utilization, cancellation rate, dashboards | Aggregates/read models | Consumes all domain events |

## 5. Low-Level Backend Architecture Diagram

```mermaid
flowchart LR
    subgraph NestJS_Service_Template[Common NestJS Service Structure]
        Controller[REST Controllers]
        Guards[JWT / RBAC Guards]
        DTO[DTOs + Validation Pipes]
        Service[Domain Service]
        Repo[Repository / Prisma or TypeORM]
        Publisher[Event Publisher]
        Consumer[Event Consumers]
        Config[Config Module]
        Observability[Logger + Metrics + Tracing]
    end

    Controller --> Guards --> DTO --> Service
    Service --> Repo --> PostgreSQL[(PostgreSQL)]
    Service --> Redis[(Redis)]
    Service --> Publisher --> RabbitMQ[(RabbitMQ)]
    RabbitMQ --> Consumer --> Service
    Observability --> Prometheus[Prometheus]
    Observability --> ELK[ELK]
```

## 6. Service Communication Diagram

```mermaid
flowchart TB
    Gateway[API Gateway]
    Auth[Auth Service]
    User[User Service]
    Appointment[Appointment Service]
    Availability[Availability Service]
    Consultation[Consultation Service]
    Records[Medical Records Service]
    Prescription[Prescription Service]
    Notification[Notification Service]
    Rescheduler[Rescheduler Service]
    Audit[Audit Service]
    Analytics[Analytics Service]
    MQ[(RabbitMQ)]

    Gateway --> Auth
    Gateway --> User
    Gateway --> Appointment
    Gateway --> Availability
    Gateway --> Consultation
    Gateway --> Records
    Gateway --> Prescription

    Appointment --> Availability
    Appointment --> User
    Consultation --> Appointment
    Consultation --> Records
    Prescription --> Consultation
    Prescription --> Records
    Rescheduler --> Appointment
    Rescheduler --> Availability
    Rescheduler --> Notification

    Auth --> MQ
    User --> MQ
    Appointment --> MQ
    Availability --> MQ
    Consultation --> MQ
    Records --> MQ
    Prescription --> MQ
    Rescheduler --> MQ

    MQ --> Notification
    MQ --> Audit
    MQ --> Analytics
```

## 7. Database ER Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    ROLES ||--o{ PERMISSIONS : grants
    USERS ||--o| PATIENTS : has
    USERS ||--o| DOCTORS : has
    PATIENTS ||--o{ APPOINTMENTS : books
    DOCTORS ||--o{ APPOINTMENTS : receives
    DOCTORS ||--o{ DOCTOR_AVAILABILITY : defines
    APPOINTMENTS ||--o{ APPOINTMENT_HISTORY : changes
    APPOINTMENTS ||--o| CONSULTATIONS : produces
    CONSULTATIONS ||--o{ PRESCRIPTIONS : creates
    PATIENTS ||--o{ MEDICAL_RECORDS : owns
    MEDICAL_RECORDS ||--o{ UPLOADED_DOCUMENTS : versions
    APPOINTMENTS ||--o{ RESCHEDULE_HISTORY : reschedules
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : performs

    USERS {
        uuid id PK
        uuid role_id FK
        string email UK
        string password_hash
        string phone
        string status
        boolean email_verified
        timestamptz created_at
        timestamptz updated_at
    }

    PATIENTS {
        uuid id PK
        uuid user_id FK
        string first_name
        string last_name
        date dob
        string gender
        jsonb address
        string emergency_contact
        timestamptz created_at
    }

    DOCTORS {
        uuid id PK
        uuid user_id FK
        string first_name
        string last_name
        string specialization
        string license_number UK
        int consultation_duration_minutes
        string status
        timestamptz created_at
    }

    APPOINTMENTS {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        timestamptz start_time
        timestamptz end_time
        string status
        int priority_number
        string reason
        timestamptz created_at
    }

    APPOINTMENT_HISTORY {
        uuid id PK
        uuid appointment_id FK
        string old_status
        string new_status
        uuid changed_by FK
        string change_reason
        timestamptz changed_at
    }

    DOCTOR_AVAILABILITY {
        uuid id PK
        uuid doctor_id FK
        timestamptz start_time
        timestamptz end_time
        string availability_type
        string status
        string reason
    }

    CONSULTATIONS {
        uuid id PK
        uuid appointment_id FK
        uuid patient_id FK
        uuid doctor_id FK
        text notes
        string diagnosis
        string status
        timestamptz completed_at
    }

    PRESCRIPTIONS {
        uuid id PK
        uuid consultation_id FK
        uuid patient_id FK
        uuid doctor_id FK
        jsonb medications
        text instructions
        string pdf_s3_key
        timestamptz created_at
    }

    MEDICAL_RECORDS {
        uuid id PK
        uuid patient_id FK
        string record_type
        string title
        int current_version
        string sensitivity_level
        timestamptz created_at
    }

    UPLOADED_DOCUMENTS {
        uuid id PK
        uuid medical_record_id FK
        int version
        string s3_key
        string checksum_sha256
        string content_type
        bigint size_bytes
        uuid uploaded_by FK
        timestamptz uploaded_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        string channel
        string type
        string status
        jsonb payload
        timestamptz sent_at
    }

    RESCHEDULE_HISTORY {
        uuid id PK
        uuid appointment_id FK
        uuid old_doctor_id FK
        uuid new_doctor_id FK
        timestamptz old_start_time
        timestamptz new_start_time
        string reason
        string patient_response
        uuid initiated_by FK
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_user_id FK
        string action
        string resource_type
        uuid resource_id
        inet ip_address
        string user_agent
        jsonb metadata
        timestamptz created_at
    }

    ROLES {
        uuid id PK
        string name UK
        string description
    }

    PERMISSIONS {
        uuid id PK
        uuid role_id FK
        string resource
        string action
    }
```

## 8. Database Schema, Relationships, and Indexes

### `roles`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `name` | VARCHAR(50) | Unique, not null. Values: `PATIENT`, `DOCTOR`, `SUPERVISOR`, `ADMIN` |
| `description` | TEXT | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |

Indexes: unique `idx_roles_name`.

### `permissions`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `role_id` | UUID | FK `roles.id` |
| `resource` | VARCHAR(80) | Not null |
| `action` | VARCHAR(80) | Not null |

Indexes: unique `idx_permissions_role_resource_action`.

### `users`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `role_id` | UUID | FK `roles.id`, not null |
| `email` | VARCHAR(255) | Unique, not null |
| `password_hash` | TEXT | Not null |
| `phone` | VARCHAR(30) | Nullable |
| `status` | VARCHAR(30) | `ACTIVE`, `LOCKED`, `DISABLED`, `PENDING_VERIFICATION` |
| `email_verified` | BOOLEAN | Default false |
| `mfa_enabled` | BOOLEAN | Default false |
| `last_login_at` | TIMESTAMPTZ | Nullable |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: unique `idx_users_email`, `idx_users_role_status`, `idx_users_created_at`.

### `patients`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | Unique FK `users.id` |
| `first_name`, `last_name` | VARCHAR(100) | Not null |
| `dob` | DATE | Nullable |
| `gender` | VARCHAR(30) | Nullable |
| `address` | JSONB | Nullable |
| `emergency_contact` | VARCHAR(50) | Nullable |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: unique `idx_patients_user_id`, `idx_patients_name`, GIN `idx_patients_address`.

### `doctors`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | Unique FK `users.id` |
| `first_name`, `last_name` | VARCHAR(100) | Not null |
| `specialization` | VARCHAR(120) | Not null |
| `license_number` | VARCHAR(80) | Unique, not null |
| `consultation_duration_minutes` | INT | Default 30 |
| `status` | VARCHAR(30) | `ACTIVE`, `INACTIVE`, `ON_LEAVE`, `SUSPENDED` |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: unique `idx_doctors_user_id`, unique `idx_doctors_license`, `idx_doctors_specialization_status`.

### `doctor_availability`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `doctor_id` | UUID | FK `doctors.id` |
| `start_time`, `end_time` | TIMESTAMPTZ | Not null |
| `availability_type` | VARCHAR(30) | `AVAILABLE`, `BLOCKED`, `LEAVE`, `EMERGENCY` |
| `status` | VARCHAR(30) | `ACTIVE`, `CANCELLED` |
| `reason` | TEXT | Nullable |
| `created_by` | UUID | FK `users.id` |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_availability_doctor_time`, `idx_availability_type_time`. Add exclusion constraint to prevent overlapping active available slots for same doctor.

### `appointments`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `patient_id` | UUID | FK `patients.id` |
| `doctor_id` | UUID | FK `doctors.id` |
| `start_time`, `end_time` | TIMESTAMPTZ | Not null |
| `status` | VARCHAR(30) | `PENDING`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `RESCHEDULED`, `NO_SHOW`, `AWAITING_PATIENT_CONFIRMATION` |
| `priority_number` | INT | Monotonic per doctor/day or per affected batch |
| `reason` | TEXT | Nullable |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_appointments_patient_time`, `idx_appointments_doctor_time`, `idx_appointments_status_time`, unique partial `uniq_active_doctor_slot` on `(doctor_id,start_time,end_time)` where status in active states.

### `appointment_history`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `appointment_id` | UUID | FK `appointments.id` |
| `old_status`, `new_status` | VARCHAR(30) | Nullable/not null |
| `changed_by` | UUID | FK `users.id` |
| `change_reason` | TEXT | Nullable |
| `metadata` | JSONB | Nullable |
| `changed_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_appointment_history_appointment`, `idx_appointment_history_changed_at`.

### `consultations`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `appointment_id` | UUID | Unique FK `appointments.id` |
| `patient_id` | UUID | FK `patients.id` |
| `doctor_id` | UUID | FK `doctors.id` |
| `notes` | TEXT | Encrypted at application or column layer |
| `diagnosis` | TEXT | Encrypted/sensitive |
| `status` | VARCHAR(30) | `OPEN`, `COMPLETED`, `AMENDED` |
| `completed_at` | TIMESTAMPTZ | Nullable |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: unique `idx_consultations_appointment`, `idx_consultations_patient_created`, `idx_consultations_doctor_created`.

### `prescriptions`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `consultation_id` | UUID | FK `consultations.id` |
| `patient_id` | UUID | FK `patients.id` |
| `doctor_id` | UUID | FK `doctors.id` |
| `medications` | JSONB | Not null, encrypted if required |
| `instructions` | TEXT | Nullable |
| `pdf_s3_key` | TEXT | Nullable |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_prescriptions_consultation`, `idx_prescriptions_patient_created`, GIN `idx_prescriptions_medications`.

### `medical_records`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `patient_id` | UUID | FK `patients.id` |
| `record_type` | VARCHAR(50) | `REPORT`, `SCAN`, `PRESCRIPTION`, `HISTORY`, `LAB_RESULT` |
| `title` | VARCHAR(255) | Not null |
| `current_version` | INT | Default 1 |
| `sensitivity_level` | VARCHAR(30) | `NORMAL`, `SENSITIVE`, `RESTRICTED` |
| `created_at`, `updated_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_medical_records_patient_type`, `idx_medical_records_created_at`.

### `uploaded_documents`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `medical_record_id` | UUID | FK `medical_records.id` |
| `version` | INT | Not null |
| `s3_key` | TEXT | Not null |
| `checksum_sha256` | CHAR(64) | Not null |
| `content_type` | VARCHAR(120) | Not null |
| `size_bytes` | BIGINT | Not null |
| `encryption_key_ref` | TEXT | KMS key reference |
| `uploaded_by` | UUID | FK `users.id` |
| `uploaded_at` | TIMESTAMPTZ | Not null |

Indexes: unique `idx_uploaded_documents_record_version`, `idx_uploaded_documents_uploaded_at`, `idx_uploaded_documents_checksum`.

### `notifications`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK `users.id` |
| `channel` | VARCHAR(20) | `EMAIL`, `SMS`, `PUSH` |
| `type` | VARCHAR(80) | Trigger type |
| `status` | VARCHAR(30) | `QUEUED`, `SENT`, `FAILED`, `RETRYING` |
| `payload` | JSONB | Template variables |
| `provider_message_id` | VARCHAR(255) | Nullable |
| `sent_at` | TIMESTAMPTZ | Nullable |
| `created_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_notifications_user_created`, `idx_notifications_status_created`.

### `reschedule_history`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `appointment_id` | UUID | FK `appointments.id` |
| `old_doctor_id`, `new_doctor_id` | UUID | FK `doctors.id` |
| `old_start_time`, `old_end_time` | TIMESTAMPTZ | Not null |
| `new_start_time`, `new_end_time` | TIMESTAMPTZ | Not null |
| `reason` | TEXT | Not null |
| `patient_response` | VARCHAR(30) | `PENDING`, `ACCEPTED`, `REJECTED`, `EXPIRED` |
| `initiated_by` | UUID | FK `users.id` |
| `created_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_reschedule_appointment`, `idx_reschedule_patient_response`, `idx_reschedule_created_at`.

### `audit_logs`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `actor_user_id` | UUID | FK `users.id`, nullable for system |
| `action` | VARCHAR(120) | Not null |
| `resource_type` | VARCHAR(120) | Not null |
| `resource_id` | UUID | Nullable |
| `ip_address` | INET | Nullable |
| `user_agent` | TEXT | Nullable |
| `correlation_id` | UUID | Not null |
| `metadata` | JSONB | Redacted PHI where possible |
| `created_at` | TIMESTAMPTZ | Not null |

Indexes: `idx_audit_actor_created`, `idx_audit_resource`, `idx_audit_correlation`, BRIN `idx_audit_created_brin`.

## 9. Appointment Booking Sequence Diagram

```mermaid
sequenceDiagram
    participant Patient
    participant Gateway as API Gateway
    participant Auth as Auth Service
    participant Appt as Appointment Service
    participant Avail as Availability Service
    participant Redis
    participant DB as PostgreSQL
    participant MQ as RabbitMQ
    participant Notify as Notification Service

    Patient->>Gateway: POST /appointments
    Gateway->>Auth: Validate JWT + RBAC
    Auth-->>Gateway: Authorized
    Gateway->>Appt: Create appointment request
    Appt->>Avail: Validate doctor slot
    Avail->>Redis: Acquire slot lock
    Avail->>DB: Check active availability and conflicts
    DB-->>Avail: Slot available
    Avail-->>Appt: Slot confirmed
    Appt->>DB: Insert appointment + history in transaction
    Appt->>MQ: Publish appointment.booked
    MQ->>Notify: Consume appointment.booked
    Notify->>Patient: Send confirmation
    Appt-->>Gateway: 201 Created
    Gateway-->>Patient: Appointment details
```

## 10. Consultation Sequence Diagram

```mermaid
sequenceDiagram
    participant Doctor
    participant Gateway
    participant Auth
    participant Consult as Consultation Service
    participant Records as Medical Records Service
    participant Rx as Prescription Service
    participant S3
    participant DB as PostgreSQL
    participant MQ as RabbitMQ
    participant Notify

    Doctor->>Gateway: GET /patients/{id}/records
    Gateway->>Auth: Validate doctor access
    Gateway->>Records: Request authorized records
    Records->>DB: Fetch record metadata
    Records-->>Gateway: Records + signed download URLs

    Doctor->>Gateway: POST /consultations
    Gateway->>Consult: Create notes/diagnosis
    Consult->>DB: Save consultation
    Doctor->>Gateway: POST /prescriptions
    Gateway->>Rx: Generate prescription
    Rx->>DB: Save prescription data
    Rx->>S3: Store generated PDF
    Rx->>MQ: Publish prescription.uploaded
    MQ->>Notify: Notify patient
    Consult->>MQ: Publish consultation.completed
```

## 11. Appointment Rescheduler Workflow Diagram

```mermaid
flowchart TD
    A[Supervisor selects doctor, affected appointment, or unavailable window] --> B[Enter reason and desired date/time policy]
    B --> C[Validate supervisor permission]
    C --> D[Find affected confirmed/pending appointments]
    D --> E[Sort by original start time and priority_number]
    E --> F[Fetch doctor availability and blocked dates]
    F --> G[Suggest best available slots]
    G --> H{Supervisor approves suggested plan?}
    H -- No --> I[Supervisor adjusts date/time/doctor]
    I --> F
    H -- Yes --> J[Begin reschedule transaction batch]
    J --> K[Acquire Redis locks per target slot]
    K --> L{Any slot conflict?}
    L -- Yes --> M[Release locks and recompute suggestions]
    M --> F
    L -- No --> N[Update appointments to AWAITING_PATIENT_CONFIRMATION or CONFIRMED]
    N --> O[Insert appointment_history and reschedule_history]
    O --> P[Publish appointment.rescheduled events]
    P --> Q[Notify patients by email/SMS/push]
    Q --> R{Patient accepts?}
    R -- Accept --> S[Mark reschedule accepted and appointment confirmed]
    R -- Reject --> T[Offer next best slots or cancel per policy]
    R -- No response --> U[Escalate reminder / expire after SLA]
    S --> V[Write immutable audit trail]
    T --> V
    U --> V
```

## 12. Appointment Rescheduler Sequence Diagram

```mermaid
sequenceDiagram
    participant Admin as Supervisor/Admin
    participant Gateway
    participant Rescheduler
    participant Availability
    participant Appointment
    participant Redis
    participant DB as PostgreSQL
    participant MQ as RabbitMQ
    participant Notify
    participant Patient

    Admin->>Gateway: POST /rescheduler/preview
    Gateway->>Rescheduler: Preview affected appointments
    Rescheduler->>Appointment: Get appointments in affected window
    Appointment->>DB: Query active appointments
    Rescheduler->>Availability: Get candidate slots
    Availability->>DB: Query availability and blocks
    Rescheduler-->>Gateway: Ordered reschedule plan

    Admin->>Gateway: POST /rescheduler/execute
    Gateway->>Rescheduler: Execute approved plan
    Rescheduler->>Redis: Acquire distributed locks for all target slots
    Rescheduler->>DB: Transaction: update appointments, history, reschedule_history
    Rescheduler->>MQ: appointment.rescheduled
    MQ->>Notify: Send reschedule alert
    Notify->>Patient: New appointment proposal
    Patient->>Gateway: POST /rescheduler/{id}/accept
    Gateway->>Rescheduler: Record patient response
    Rescheduler->>DB: Confirm appointment and response
    Rescheduler->>MQ: reschedule.accepted
```

## 13. Medical Record Management Flow Diagram

```mermaid
flowchart LR
    Patient[Patient / Doctor] --> Gateway[API Gateway]
    Gateway --> Auth[Auth + RBAC]
    Auth --> Records[Medical Records Service]
    Records --> Virus[Malware Scan Queue]
    Records --> S3[S3 Private Bucket with KMS]
    Records --> DB[(PostgreSQL Metadata)]
    Records --> Audit[Audit Logs]

    Patient -->|Upload file metadata| Records
    Records -->|Generate pre-signed PUT URL| S3
    S3 -->|ObjectCreated event| Virus
    Virus -->|Clean| Records
    Records -->|Create version metadata| DB
    Records -->|Publish record.uploaded| MQ[(RabbitMQ)]
    MQ --> Notify[Notification Service]

    Patient -->|Download request| Gateway
    Records -->|Authorize owner/doctor/admin access| Auth
    Records -->|Create short-lived pre-signed GET URL| S3
    Records --> Audit
```

## 14. AWS Deployment Architecture Diagram

```mermaid
flowchart TB
    Internet[Internet] --> Route53[Route 53]
    Route53 --> CloudFront[CloudFront]
    CloudFront --> WAF[AWS WAF]
    WAF --> ALB[Public ALB]

    subgraph VPC[VPC across 3 AZs]
        subgraph Public[Public Subnets]
            ALB
            NAT[NAT Gateways]
        end

        subgraph Private[Private App Subnets]
            EKS[EKS Cluster]
            Gateway[API Gateway Pods]
            Services[NestJS Microservice Pods]
            Workers[Worker Pods]
        end

        subgraph Data[Private Data Subnets]
            RDS[(RDS PostgreSQL Multi-AZ)]
            ReadReplica[(RDS Read Replicas)]
            ElastiCache[(Redis Cluster)]
            Rabbit[(Amazon MQ RabbitMQ)]
        end
    end

    Services --> RDS
    Services --> ReadReplica
    Services --> ElastiCache
    Services --> Rabbit
    Services --> S3[(S3 Private Buckets + KMS)]
    Services --> Secrets[Secrets Manager]
    Services --> KMS[AWS KMS]
    EKS --> ECR[ECR Container Registry]
    EKS --> CloudWatch[CloudWatch]
    Services --> Prom[Prometheus]
    Prom --> Grafana[Grafana]
    Services --> OpenSearch[OpenSearch / ELK]
```

## 15. Security Architecture Diagram

```mermaid
flowchart TB
    Client --> HTTPS[HTTPS / TLS 1.2+]
    HTTPS --> WAF[AWS WAF + Rate Limits]
    WAF --> Gateway[API Gateway]
    Gateway --> JWT[JWT Validation]
    JWT --> RBAC[RBAC Permission Guard]
    RBAC --> Service[Domain Service]
    Service --> Validation[DTO Validation + Sanitization]
    Service --> DB[(PostgreSQL TLS + Encrypted Storage)]
    Service --> S3[(S3 SSE-KMS + Bucket Policies)]
    Service --> Audit[Immutable Audit Logs]
    Service --> Secrets[Secrets Manager]
    Secrets --> KMS[AWS KMS]
    Gateway --> CSRF[CSRF Protection for Cookie Flows]
    Gateway --> CORS[Strict CORS]
```

## 16. REST API Documentation

All endpoints are served through `/api/v1`. Protected endpoints require `Authorization: Bearer <access_token>`. Responses include `correlationId`.

### Authentication APIs

#### `POST /auth/signup`

Request:

```json
{
  "role": "PATIENT",
  "email": "patient@example.com",
  "password": "StrongPassword!123",
  "phone": "+15551234567",
  "profile": {
    "firstName": "Asha",
    "lastName": "Rao",
    "dob": "1990-02-18",
    "gender": "FEMALE"
  }
}
```

Response `201`:

```json
{
  "userId": "uuid",
  "emailVerificationRequired": true,
  "message": "Signup successful"
}
```

Status codes: `201`, `400`, `409`, `422`, `429`.

#### `POST /auth/login`

Request:

```json
{
  "email": "patient@example.com",
  "password": "StrongPassword!123"
}
```

Response `200`:

```json
{
  "accessToken": "jwt",
  "refreshToken": "opaque-refresh-token",
  "expiresIn": 900,
  "user": {
    "id": "uuid",
    "role": "PATIENT"
  }
}
```

Status codes: `200`, `401`, `403`, `423`, `429`.

#### `POST /auth/refresh`

Request: `{ "refreshToken": "opaque-refresh-token" }`

Response `200`: `{ "accessToken": "jwt", "refreshToken": "rotated-refresh-token", "expiresIn": 900 }`

Status codes: `200`, `401`, `429`.

#### `POST /auth/forgot-password`

Request: `{ "email": "patient@example.com" }`

Response `202`: `{ "message": "If the account exists, reset instructions will be sent" }`

#### `POST /auth/reset-password`

Request: `{ "token": "reset-token", "newPassword": "NewStrongPassword!123" }`

Response `200`: `{ "message": "Password reset successful" }`

#### `POST /auth/verify-email`

Request: `{ "token": "verification-token" }`

Response `200`: `{ "message": "Email verified" }`

### Patient APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `GET` | `/patients/me` | View own profile | Patient |
| `PATCH` | `/patients/me` | Update own profile | Patient |
| `GET` | `/patients/me/dashboard` | Dashboard overview | Patient |
| `GET` | `/patients/me/appointments` | Upcoming/history list | Patient |
| `GET` | `/patients/me/medical-history` | Complete medical timeline | Patient |

`PATCH /patients/me` request:

```json
{
  "firstName": "Asha",
  "lastName": "Rao",
  "address": {
    "line1": "10 Main St",
    "city": "Bengaluru",
    "country": "IN"
  },
  "emergencyContact": "+15559876543"
}
```

Response `200`: `{ "id": "uuid", "profileUpdated": true }`

### Doctor APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `GET` | `/doctors` | Search doctors by specialization/name | Patient/Admin |
| `GET` | `/doctors/{doctorId}` | Doctor profile | Patient/Admin |
| `GET` | `/doctors/me/dashboard` | Today's/upcoming stats | Doctor |
| `GET` | `/doctors/me/appointments` | Doctor appointments | Doctor |
| `GET` | `/doctors/me/patients/{patientId}` | Patient history for active clinical relationship | Doctor |

`GET /doctors?specialization=cardiology&date=2026-07-01` response `200`:

```json
{
  "items": [
    {
      "doctorId": "uuid",
      "name": "Dr. Meera Singh",
      "specialization": "Cardiology",
      "nextAvailableSlot": "2026-07-01T09:30:00Z"
    }
  ],
  "page": 1,
  "total": 24
}
```

### Appointment APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `POST` | `/appointments` | Book appointment | Patient/Admin |
| `GET` | `/appointments/{id}` | View appointment | Patient/Doctor/Admin |
| `PATCH` | `/appointments/{id}/cancel` | Cancel appointment | Patient/Admin |
| `GET` | `/appointments` | Admin search/list | Admin/Supervisor |
| `PATCH` | `/appointments/{id}/approve` | Approve if approval workflow enabled | Admin/Supervisor |

`POST /appointments` request:

```json
{
  "doctorId": "uuid",
  "startTime": "2026-07-01T09:30:00Z",
  "reason": "Follow-up consultation"
}
```

Response `201`:

```json
{
  "appointmentId": "uuid",
  "status": "CONFIRMED",
  "doctorId": "uuid",
  "patientId": "uuid",
  "startTime": "2026-07-01T09:30:00Z",
  "endTime": "2026-07-01T10:00:00Z"
}
```

Status codes: `201`, `400`, `401`, `403`, `409`, `422`.

### Availability APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `GET` | `/availability/doctors/{doctorId}` | View availability | Patient/Doctor/Admin |
| `POST` | `/availability` | Create availability slots | Doctor/Admin |
| `POST` | `/availability/block` | Block dates or emergency unavailable | Doctor/Admin |
| `PATCH` | `/availability/{id}` | Update slot | Doctor/Admin |
| `DELETE` | `/availability/{id}` | Cancel slot | Doctor/Admin |

`POST /availability/block` request:

```json
{
  "doctorId": "uuid",
  "startTime": "2026-07-01T00:00:00Z",
  "endTime": "2026-07-03T23:59:59Z",
  "type": "EMERGENCY",
  "reason": "Illness"
}
```

Response `202`: `{ "availabilityBlockId": "uuid", "affectedAppointments": 18 }`

### Consultation APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `POST` | `/consultations` | Create/complete consultation | Doctor |
| `GET` | `/consultations/{id}` | View consultation | Patient/Doctor/Admin |
| `PATCH` | `/consultations/{id}` | Amend notes | Doctor |

`POST /consultations` request:

```json
{
  "appointmentId": "uuid",
  "notes": "Patient reports reduced symptoms.",
  "diagnosis": "Improving hypertension",
  "status": "COMPLETED"
}
```

Response `201`: `{ "consultationId": "uuid", "status": "COMPLETED" }`

### Prescription APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `POST` | `/prescriptions` | Create prescription and generate PDF | Doctor |
| `GET` | `/prescriptions/{id}` | View prescription | Patient/Doctor/Admin |
| `GET` | `/prescriptions/{id}/pdf` | Short-lived download URL | Patient/Doctor/Admin |

`POST /prescriptions` request:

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

Response `201`:

```json
{
  "prescriptionId": "uuid",
  "pdfUrl": "https://signed-url",
  "createdAt": "2026-07-01T10:15:00Z"
}
```

### Medical Record APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `POST` | `/medical-records` | Create upload intent and metadata | Patient/Doctor |
| `POST` | `/medical-records/{id}/versions` | Upload new version intent | Patient/Doctor |
| `GET` | `/medical-records` | List authorized records | Patient/Doctor/Admin |
| `GET` | `/medical-records/{id}` | Record metadata | Patient/Doctor/Admin |
| `GET` | `/medical-records/{id}/download` | Short-lived download URL | Patient/Doctor/Admin |
| `DELETE` | `/medical-records/{id}` | Soft delete/retention policy | Patient/Admin |

`POST /medical-records` request:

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

Response `201`:

```json
{
  "medicalRecordId": "uuid",
  "documentVersion": 1,
  "uploadUrl": "https://signed-put-url",
  "s3Key": "patients/uuid/records/uuid/v1/blood-test.pdf"
}
```

### Notification APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `GET` | `/notifications` | List user notifications | Authenticated |
| `PATCH` | `/notifications/{id}/read` | Mark read | Authenticated |
| `POST` | `/notifications/test` | Send test message | Admin |

Response `200`:

```json
{
  "items": [
    {
      "id": "uuid",
      "type": "APPOINTMENT_REMINDER",
      "channel": "PUSH",
      "status": "SENT",
      "createdAt": "2026-07-01T08:00:00Z"
    }
  ]
}
```

### Admin APIs

| Method | Endpoint | Purpose | Roles |
|---|---|---|---|
| `POST` | `/admin/doctors` | Add doctor | Admin/Supervisor |
| `PATCH` | `/admin/doctors/{id}` | Update doctor | Admin/Supervisor |
| `DELETE` | `/admin/doctors/{id}` | Remove/deactivate doctor | Admin |
| `GET` | `/admin/appointments` | View all appointments | Admin/Supervisor |
| `GET` | `/admin/dashboard` | Appointment statistics | Admin/Supervisor |
| `GET` | `/admin/audit-logs` | Audit search | Admin |

`POST /admin/doctors` request:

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

Response `201`: `{ "doctorId": "uuid", "userId": "uuid", "status": "ACTIVE" }`

### Rescheduler APIs

#### `POST /rescheduler/preview`

Request:

```json
{
  "doctorId": "uuid",
  "affectedStartTime": "2026-07-01T00:00:00Z",
  "affectedEndTime": "2026-07-03T23:59:59Z",
  "reason": "Doctor illness",
  "preferredStartTime": "2026-07-04T09:00:00Z",
  "sameDoctorOnly": true
}
```

Response `200`:

```json
{
  "affectedAppointments": 18,
  "planId": "uuid",
  "suggestions": [
    {
      "appointmentId": "uuid",
      "patientId": "uuid",
      "oldStartTime": "2026-07-01T09:00:00Z",
      "newStartTime": "2026-07-04T09:00:00Z",
      "priorityNumber": 1
    }
  ],
  "conflicts": []
}
```

#### `POST /rescheduler/execute`

Request:

```json
{
  "planId": "uuid",
  "notifyPatients": true,
  "requirePatientAcceptance": true
}
```

Response `202`:

```json
{
  "batchId": "uuid",
  "status": "PROCESSING",
  "rescheduledAppointments": 18
}
```

#### `POST /rescheduler/{rescheduleHistoryId}/accept`

Request: `{ "accepted": true }`

Response `200`: `{ "appointmentId": "uuid", "status": "CONFIRMED", "patientResponse": "ACCEPTED" }`

Status codes for rescheduler APIs: `200`, `202`, `400`, `401`, `403`, `404`, `409`, `422`.

## 17. Automatic Rescheduler Design

The rescheduler should be implemented as a deterministic batch workflow with optimistic database constraints and Redis distributed locks.

Core algorithm:

1. Identify affected appointments where `doctor_id = target doctor`, appointment time overlaps unavailable window, and status is `PENDING`, `CONFIRMED`, or `AWAITING_PATIENT_CONFIRMATION`.
2. Sort by `priority_number`, then original `start_time`, then `created_at`.
3. Query candidate slots from `doctor_availability` where `availability_type = AVAILABLE`, excluding blocked/leave/emergency windows.
4. Exclude slots already occupied by active appointments.
5. Suggest slots in queue order. For each appointment, preserve relative priority by assigning the earliest valid slot after the preferred start time.
6. On execution, acquire Redis locks using keys like `slot:{doctorId}:{startTime}` with short TTL.
7. Within a PostgreSQL transaction:
   - Re-check slot availability.
   - Update appointment time and status.
   - Insert `appointment_history`.
   - Insert `reschedule_history`.
8. Publish `appointment.rescheduled` events.
9. Notify patients.
10. Track patient acceptance, rejection, no-response expiry, and follow-up suggestions.

Double-booking protection:

- Redis slot locks for low-latency contention control.
- PostgreSQL unique partial index on active doctor slot.
- Serializable or repeatable-read transaction for batch execution.
- Idempotency keys for preview/execute requests.

## 18. Notification System

Notification events:

| Trigger | Event | Channels |
|---|---|---|
| Appointment booked | `appointment.booked` | Email, SMS, push |
| Appointment cancelled | `appointment.cancelled` | Email, SMS, push |
| Reminder | Scheduled `appointment.reminder_due` | SMS, push, optional email |
| Appointment rescheduled | `appointment.rescheduled` | Email, SMS, push |
| Prescription uploaded | `prescription.uploaded` | Email, push |

Implementation:

- Notification Service consumes RabbitMQ events.
- Use templates with locale support.
- Store delivery attempts in `notifications`.
- Retry transient provider failures with exponential backoff.
- Use dead-letter queues for failed messages.
- Reminder worker scans upcoming appointments or uses delayed queues.

## 19. Analytics Dashboard Metrics

| Metric | Source | Aggregation |
|---|---|---|
| Daily appointments | `appointments` / events | Count by day, department, doctor |
| Doctor utilization | availability + appointments | Booked minutes / available minutes |
| Patient visits | completed appointments | Count by patient, clinic, period |
| Reschedule frequency | `reschedule_history` | Count by reason, doctor, period |
| Most active doctors | completed appointments | Top N by volume |
| Cancellation rate | appointment status history | Cancelled / booked |

Use event consumers to maintain read models and materialized views. Keep analytics workloads off the primary transactional database by using replicas or a dedicated analytics store.

## 20. Security Requirements

- JWT access tokens with short expiry, refresh-token rotation, reuse detection, and server-side revocation.
- RBAC enforced at gateway and service layer.
- MFA-ready user model with `mfa_enabled`, factor tables, challenge endpoints, and step-up auth for sensitive actions.
- Password hashing with bcrypt or Argon2id. If bcrypt is selected, use a strong cost factor and periodic tuning.
- HTTPS everywhere with TLS 1.2+.
- Strict input validation using NestJS DTOs, `class-validator`, and request size limits.
- SQL injection protection through parameterized queries via ORM/query builder.
- XSS protection through output encoding, strict content security policy, and sanitized rich text if ever accepted.
- CSRF protection for cookie-based auth flows. For mobile bearer-token flows, prefer Authorization header and strict CORS.
- API rate limiting by user, IP, endpoint sensitivity, and login failure count.
- Encrypt data in transit between services and databases where supported.
- Encrypt medical documents at rest using S3 SSE-KMS.
- Encrypt sensitive medical fields at application or column level.
- Immutable audit logs for medical-record access, prescription access, rescheduling, auth events, and admin actions.
- Secrets stored in AWS Secrets Manager, never in images or source.
- Principle of least privilege for IAM, database users, S3 bucket policies, and Kubernetes service accounts.

## 21. Scalability Strategy

- Run stateless NestJS services as horizontally scalable Kubernetes deployments.
- Use HPA based on CPU, memory, request rate, RabbitMQ queue depth, and latency.
- Split read-heavy APIs to PostgreSQL read replicas.
- Cache doctor search, availability windows, dashboard summaries, and permission lookups in Redis.
- Use Redis distributed locks for appointment slot contention.
- Use RabbitMQ for asynchronous notifications, audit logs, analytics, PDF generation, and reschedule workflows.
- Place CloudFront CDN in front of static assets and document-download acceleration where compliant.
- Partition large tables such as `appointments`, `audit_logs`, `notifications`, and `appointment_history` by time.
- Use bulkheads: separate worker deployments for notification, analytics, prescription PDFs, malware scan callbacks, and rescheduler execution.
- Apply backpressure with queue limits, retry policies, and dead-letter exchanges.

## 22. Database Optimization Strategy

- Use UUID primary keys with generated values; consider UUIDv7 for index locality.
- Add partial unique index to prevent active double booking.
- Add composite indexes for common query paths:
  - `(doctor_id, start_time, status)` on `appointments`.
  - `(patient_id, start_time DESC)` on `appointments`.
  - `(patient_id, created_at DESC)` on `medical_records`.
  - `(actor_user_id, created_at DESC)` on `audit_logs`.
- Use BRIN indexes for very large append-only timestamp tables.
- Partition:
  - `audit_logs` monthly.
  - `notifications` monthly.
  - `appointments` quarterly or monthly at very high volume.
- Use read replicas for dashboards and history views.
- Use materialized views for analytics.
- Keep S3 document bodies out of PostgreSQL; store only metadata and checksums.
- Run regular `VACUUM`, `ANALYZE`, and index bloat monitoring.
- Use connection pooling with PgBouncer or RDS Proxy.
- Use migration tooling with rollback scripts and zero-downtime migration patterns.

## 23. Production Deployment Strategy

1. Containerize each NestJS service with multi-stage Docker builds.
2. Push images to AWS ECR.
3. Deploy to EKS using Helm or Kustomize.
4. Use GitHub Actions pipeline:
   - Install dependencies.
   - Lint.
   - Unit tests.
   - Integration tests with PostgreSQL, Redis, RabbitMQ.
   - Build Docker image.
   - Security scan image and dependencies.
   - Push to ECR.
   - Deploy to staging.
   - Run smoke tests.
   - Manual approval for production.
   - Progressive rollout using blue/green or canary.
5. Store configuration in Kubernetes ConfigMaps and secrets in AWS Secrets Manager.
6. Use database migrations as controlled release jobs.
7. Use readiness/liveness probes for all services.
8. Use PodDisruptionBudgets and multi-AZ node groups.
9. Maintain disaster recovery:
   - RDS automated backups and PITR.
   - S3 versioning and lifecycle policies.
   - Cross-region backups for critical data.

## 24. Observability

- Prometheus metrics:
  - HTTP request latency, error rate, throughput.
  - Appointment booking conflict rate.
  - Rescheduler batch duration and failure rate.
  - RabbitMQ queue depth and consumer lag.
  - Notification delivery success/failure.
  - Database pool usage and query latency.
- Grafana dashboards:
  - API health.
  - Service health.
  - Appointment operations.
  - Rescheduler operations.
  - Notification delivery.
  - Infrastructure health.
- ELK/OpenSearch logging:
  - Structured JSON logs.
  - Correlation ID per request.
  - Redact PHI and secrets.
- Distributed tracing:
  - OpenTelemetry across gateway, services, RabbitMQ consumers, and database calls.

## 25. NestJS Backend Folder Structure

Recommended monorepo:

```text
smart-clinic-backend/
  apps/
    api-gateway/
      src/
        main.ts
        app.module.ts
        routes/
        filters/
        interceptors/
    auth-service/
      src/
        auth/
        tokens/
        password-reset/
        email-verification/
    user-service/
      src/
        patients/
        doctors/
        admins/
    appointment-service/
      src/
        appointments/
        booking/
        cancellation/
        history/
    availability-service/
      src/
        availability/
        blocks/
        slot-suggestion/
    consultation-service/
      src/
        consultations/
        patient-access/
    medical-records-service/
      src/
        records/
        documents/
        signed-urls/
        malware-scan/
    prescription-service/
      src/
        prescriptions/
        pdf/
        templates/
    notification-service/
      src/
        notifications/
        channels/
          email/
          sms/
          push/
        templates/
    rescheduler-service/
      src/
        preview/
        execution/
        patient-response/
    audit-service/
      src/
        audit/
        consumers/
    analytics-service/
      src/
        metrics/
        read-models/
        consumers/
  libs/
    common/
      src/
        dto/
        guards/
        decorators/
        filters/
        interceptors/
        logging/
        tracing/
        errors/
    database/
      src/
        prisma-or-typeorm/
        migrations/
        repositories/
    messaging/
      src/
        rabbitmq/
        events/
        outbox/
    security/
      src/
        rbac/
        crypto/
        validation/
    testing/
      src/
        fixtures/
        test-containers/
  infra/
    docker/
    helm/
    k8s/
    terraform/
  docs/
    api/
    architecture/
  .github/
    workflows/
      ci.yml
      deploy-staging.yml
      deploy-production.yml
```

## 26. Reliability and Consistency Patterns

- Use an outbox table per service for guaranteed event publication after database commits.
- Use idempotency keys for appointment booking, cancellation, and rescheduler execution.
- Use saga orchestration for rescheduling and prescription PDF generation.
- Use compensating actions for notification failures and patient rejection.
- Apply explicit appointment state machine transitions.
- Use dead-letter queues and replay tooling for event failures.
- Store audit events as append-only records.

## 27. Recommended Appointment State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> CONFIRMED: approved or auto-confirmed
    CONFIRMED --> COMPLETED: consultation completed
    CONFIRMED --> CANCELLED: patient/admin cancels
    CONFIRMED --> AWAITING_PATIENT_CONFIRMATION: rescheduled with acceptance required
    AWAITING_PATIENT_CONFIRMATION --> CONFIRMED: patient accepts
    AWAITING_PATIENT_CONFIRMATION --> CANCELLED: patient rejects/cancellation policy
    AWAITING_PATIENT_CONFIRMATION --> RESCHEDULED: system confirms new slot
    RESCHEDULED --> CONFIRMED
    CONFIRMED --> NO_SHOW: missed appointment
    COMPLETED --> [*]
    CANCELLED --> [*]
    NO_SHOW --> [*]
```

## 28. Healthcare Production Notes

- Treat all clinical notes, prescriptions, and documents as protected health information.
- Log access events for every medical record and prescription view/download.
- Use short-lived signed URLs for document access.
- Keep documents in private buckets with public access blocked.
- Apply retention policies based on local healthcare rules and hospital policy.
- Run periodic access reviews for doctors, admins, and supervisors.
- Separate production, staging, and development AWS accounts.
- Use synthetic monitoring and disaster recovery drills.

