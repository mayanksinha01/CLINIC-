CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE "RoleName" AS ENUM ('PATIENT', 'DOCTOR', 'SUPERVISOR');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'LOCKED', 'DISABLED', 'PENDING_VERIFICATION');
CREATE TYPE "DoctorStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ON_LEAVE', 'SUSPENDED');
CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED');
CREATE TYPE "AvailabilityType" AS ENUM ('AVAILABLE', 'BLOCKED', 'LEAVE', 'EMERGENCY');
CREATE TYPE "AvailabilityStatus" AS ENUM ('ACTIVE', 'CANCELLED');
CREATE TYPE "ConsultationStatus" AS ENUM ('OPEN', 'COMPLETED', 'AMENDED');
CREATE TYPE "RecordType" AS ENUM ('REPORT', 'SCAN', 'PRESCRIPTION', 'HISTORY', 'LAB_RESULT');
CREATE TYPE "SensitivityLevel" AS ENUM ('NORMAL', 'SENSITIVE', 'RESTRICTED');
CREATE TYPE "ScanStatus" AS ENUM ('PENDING', 'CLEAN', 'INFECTED', 'FAILED');
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'SMS', 'PUSH');
CREATE TYPE "NotificationStatus" AS ENUM ('QUEUED', 'SENT', 'FAILED', 'RETRYING');
CREATE TYPE "PatientResponse" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED');

CREATE TABLE "roles" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "name" "RoleName" NOT NULL UNIQUE,
  "description" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "users" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "role_id" UUID NOT NULL REFERENCES "roles"("id") ON DELETE RESTRICT,
  "email" VARCHAR(255) NOT NULL UNIQUE,
  "password_hash" TEXT NOT NULL,
  "phone" VARCHAR(30),
  "status" "UserStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
  "email_verified" BOOLEAN NOT NULL DEFAULT false,
  "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
  "last_login_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "refresh_tokens" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash" TEXT NOT NULL,
  "revoked" BOOLEAN NOT NULL DEFAULT false,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "patients" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id" UUID NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "first_name" VARCHAR(100) NOT NULL,
  "last_name" VARCHAR(100) NOT NULL,
  "date_of_birth" DATE,
  "gender" VARCHAR(30),
  "address" JSONB,
  "emergency_contact" VARCHAR(50),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "doctors" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id" UUID NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "first_name" VARCHAR(100) NOT NULL,
  "last_name" VARCHAR(100) NOT NULL,
  "specialization" VARCHAR(120) NOT NULL,
  "license_number" VARCHAR(80) NOT NULL UNIQUE,
  "status" "DoctorStatus" NOT NULL DEFAULT 'ACTIVE',
  "consultation_duration_minutes" INTEGER NOT NULL DEFAULT 30,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "appointments" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "patient_id" UUID NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT,
  "start_time" TIMESTAMPTZ NOT NULL,
  "end_time" TIMESTAMPTZ NOT NULL,
  "status" "AppointmentStatus" NOT NULL DEFAULT 'PENDING',
  "priority_number" INTEGER NOT NULL,
  "reason" TEXT,
  "idempotency_key" VARCHAR(120),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "appointment_history" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "appointment_id" UUID NOT NULL REFERENCES "appointments"("id") ON DELETE CASCADE,
  "old_status" "AppointmentStatus",
  "new_status" "AppointmentStatus" NOT NULL,
  "changed_by" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "change_reason" TEXT,
  "metadata" JSONB,
  "changed_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "doctor_availability" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE CASCADE,
  "start_time" TIMESTAMPTZ NOT NULL,
  "end_time" TIMESTAMPTZ NOT NULL,
  "type" "AvailabilityType" NOT NULL,
  "status" "AvailabilityStatus" NOT NULL DEFAULT 'ACTIVE',
  "reason" TEXT,
  "created_by" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "consultations" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "appointment_id" UUID NOT NULL UNIQUE REFERENCES "appointments"("id") ON DELETE RESTRICT,
  "patient_id" UUID NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT,
  "notes_encrypted" TEXT NOT NULL,
  "diagnosis_encrypted" TEXT NOT NULL,
  "treatment_encrypted" TEXT,
  "status" "ConsultationStatus" NOT NULL DEFAULT 'OPEN',
  "completed_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "prescriptions" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "consultation_id" UUID NOT NULL REFERENCES "consultations"("id") ON DELETE RESTRICT,
  "patient_id" UUID NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT,
  "medications_encrypted" JSONB NOT NULL,
  "instructions_encrypted" TEXT,
  "pdf_s3_key" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "medical_records" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "patient_id" UUID NOT NULL REFERENCES "patients"("id") ON DELETE RESTRICT,
  "record_type" "RecordType" NOT NULL,
  "title" VARCHAR(255) NOT NULL,
  "current_version" INTEGER NOT NULL DEFAULT 1,
  "sensitivity_level" "SensitivityLevel" NOT NULL DEFAULT 'NORMAL',
  "deleted_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "documents" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "medical_record_id" UUID NOT NULL REFERENCES "medical_records"("id") ON DELETE CASCADE,
  "version" INTEGER NOT NULL,
  "s3_key" TEXT NOT NULL,
  "file_name" VARCHAR(255) NOT NULL,
  "content_type" VARCHAR(120) NOT NULL,
  "size_bytes" BIGINT NOT NULL,
  "checksum_sha256" CHAR(64),
  "encryption_key_ref" TEXT,
  "malware_scan_status" "ScanStatus" NOT NULL DEFAULT 'PENDING',
  "uploaded_by" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "uploaded_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("medical_record_id", "version")
);

CREATE TABLE "notifications" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "type" VARCHAR(80) NOT NULL,
  "channel" "NotificationChannel" NOT NULL,
  "status" "NotificationStatus" NOT NULL DEFAULT 'QUEUED',
  "payload" JSONB NOT NULL,
  "provider_message_id" VARCHAR(255),
  "sent_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "reschedule_history" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "appointment_id" UUID NOT NULL REFERENCES "appointments"("id") ON DELETE CASCADE,
  "old_doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT,
  "new_doctor_id" UUID NOT NULL REFERENCES "doctors"("id") ON DELETE RESTRICT,
  "old_start_time" TIMESTAMPTZ NOT NULL,
  "old_end_time" TIMESTAMPTZ NOT NULL,
  "new_start_time" TIMESTAMPTZ NOT NULL,
  "new_end_time" TIMESTAMPTZ NOT NULL,
  "reason" TEXT NOT NULL,
  "patient_response" "PatientResponse" NOT NULL DEFAULT 'PENDING',
  "initiated_by" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "batch_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "audit_logs" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "actor_user_id" UUID REFERENCES "users"("id") ON DELETE SET NULL,
  "action" VARCHAR(120) NOT NULL,
  "resource_type" VARCHAR(120) NOT NULL,
  "resource_id" UUID,
  "ip_address" INET,
  "user_agent" TEXT,
  "correlation_id" UUID NOT NULL,
  "metadata" JSONB,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX "users_role_status_idx" ON "users"("role_id", "status");
CREATE INDEX "users_created_at_idx" ON "users"("created_at");
CREATE INDEX "refresh_tokens_user_revoked_idx" ON "refresh_tokens"("user_id", "revoked");
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");
CREATE INDEX "patients_name_idx" ON "patients"("last_name", "first_name");
CREATE INDEX "doctors_specialization_status_idx" ON "doctors"("specialization", "status");
CREATE INDEX "appointments_doctor_time_status_idx" ON "appointments"("doctor_id", "start_time", "status");
CREATE INDEX "appointments_patient_time_idx" ON "appointments"("patient_id", "start_time");
CREATE INDEX "appointments_status_time_idx" ON "appointments"("status", "start_time");
CREATE UNIQUE INDEX "appointments_active_doctor_slot_uidx" ON "appointments"("doctor_id", "start_time", "end_time") WHERE "status" IN ('PENDING', 'CONFIRMED', 'RESCHEDULED');
CREATE UNIQUE INDEX "appointments_patient_idempotency_uidx" ON "appointments"("patient_id", "idempotency_key") WHERE "idempotency_key" IS NOT NULL;
CREATE INDEX "appointment_history_appointment_changed_idx" ON "appointment_history"("appointment_id", "changed_at");
CREATE INDEX "appointment_history_changed_at_idx" ON "appointment_history"("changed_at");
CREATE INDEX "availability_doctor_time_idx" ON "doctor_availability"("doctor_id", "start_time", "end_time");
CREATE INDEX "availability_type_status_start_idx" ON "doctor_availability"("type", "status", "start_time");
CREATE INDEX "consultations_patient_created_idx" ON "consultations"("patient_id", "created_at");
CREATE INDEX "consultations_doctor_created_idx" ON "consultations"("doctor_id", "created_at");
CREATE INDEX "prescriptions_consultation_idx" ON "prescriptions"("consultation_id");
CREATE INDEX "prescriptions_patient_created_idx" ON "prescriptions"("patient_id", "created_at");
CREATE INDEX "prescriptions_doctor_created_idx" ON "prescriptions"("doctor_id", "created_at");
CREATE INDEX "medical_records_patient_type_created_idx" ON "medical_records"("patient_id", "record_type", "created_at");
CREATE INDEX "medical_records_created_at_idx" ON "medical_records"("created_at");
CREATE INDEX "documents_uploaded_at_idx" ON "documents"("uploaded_at");
CREATE INDEX "documents_checksum_idx" ON "documents"("checksum_sha256");
CREATE INDEX "notifications_user_created_idx" ON "notifications"("user_id", "created_at");
CREATE INDEX "notifications_status_created_idx" ON "notifications"("status", "created_at");
CREATE INDEX "reschedule_appointment_created_idx" ON "reschedule_history"("appointment_id", "created_at");
CREATE INDEX "reschedule_batch_idx" ON "reschedule_history"("batch_id");
CREATE INDEX "reschedule_response_created_idx" ON "reschedule_history"("patient_response", "created_at");
CREATE INDEX "audit_actor_created_idx" ON "audit_logs"("actor_user_id", "created_at");
CREATE INDEX "audit_resource_created_idx" ON "audit_logs"("resource_type", "resource_id", "created_at");
CREATE INDEX "audit_correlation_idx" ON "audit_logs"("correlation_id");

INSERT INTO "roles" ("name", "description") VALUES
  ('PATIENT', 'Patient role'),
  ('DOCTOR', 'Doctor role'),
  ('SUPERVISOR', 'Supervisor and clinic administrator role')
ON CONFLICT ("name") DO NOTHING;
