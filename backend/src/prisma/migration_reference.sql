-- backend/src/prisma/migrations/init/migration.sql
-- Generado automáticamente por: npx prisma migrate dev --name init
-- No editar manualmente. Prisma lo gestiona.

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'TUTOR', 'ADMIN');
CREATE TYPE "Section" AS ENUM ('KINDER', 'PRIMARIA', 'SECUNDARIA', 'ADMINISTRACION');
CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED_BY_USER', 'CANCELLED_BY_TUTOR');
CREATE TYPE "NotificationType"  AS ENUM ('REQUEST_RECEIVED', 'APPOINTMENT_CONFIRMED', 'APPOINTMENT_REJECTED', 'CANCELLED_BY_USER', 'CANCELLED_BY_TUTOR');

-- CreateTable users
CREATE TABLE "users" (
    "id"                  TEXT NOT NULL,
    "email"               TEXT NOT NULL,
    "password"            TEXT NOT NULL,
    "name"                TEXT NOT NULL,
    "role"                "Role" NOT NULL DEFAULT 'USER',
    "section"             "Section",
    "jobTitle"            TEXT,
    "avatarUrl"           TEXT,
    "googleAccessToken"   TEXT,
    "googleRefreshToken"  TEXT,
    "googleTokenExpiry"   TIMESTAMP(3),
    "createdAt"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"           TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateTable availabilities
CREATE TABLE "availabilities" (
    "id"         TEXT NOT NULL,
    "tutorId"    TEXT NOT NULL,
    "dayOfWeek"  INTEGER NOT NULL,
    "startTime"  TEXT NOT NULL,
    "endTime"    TEXT NOT NULL,
    "isActive"   BOOLEAN NOT NULL DEFAULT true,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "availabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable blocked_dates
CREATE TABLE "blocked_dates" (
    "id"             TEXT NOT NULL,
    "availabilityId" TEXT NOT NULL,
    "date"           TIMESTAMP(3) NOT NULL,
    "reason"         TEXT,
    CONSTRAINT "blocked_dates_pkey" PRIMARY KEY ("id")
);

-- CreateTable appointments
CREATE TABLE "appointments" (
    "id"                    TEXT NOT NULL,
    "userId"                TEXT NOT NULL,
    "tutorId"               TEXT NOT NULL,
    "scheduledAt"           TIMESTAMP(3) NOT NULL,
    "duration"              INTEGER NOT NULL DEFAULT 30,
    "reason"                TEXT,
    "status"                "AppointmentStatus" NOT NULL DEFAULT 'PENDING',
    "googleCalendarEventId" TEXT,
    "createdAt"             TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"             TIMESTAMP(3) NOT NULL,
    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable status_changes
CREATE TABLE "status_changes" (
    "id"            TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "from"          "AppointmentStatus" NOT NULL,
    "to"            "AppointmentStatus" NOT NULL,
    "changedBy"     TEXT NOT NULL,
    "note"          TEXT,
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "status_changes_pkey" PRIMARY KEY ("id")
);

-- CreateTable notifications
CREATE TABLE "notifications" (
    "id"            TEXT NOT NULL,
    "userId"        TEXT NOT NULL,
    "type"          "NotificationType" NOT NULL,
    "read"          BOOLEAN NOT NULL DEFAULT false,
    "payload"       JSONB NOT NULL,
    "appointmentId" TEXT,
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey constraints
ALTER TABLE "availabilities"  ADD CONSTRAINT "availabilities_tutorId_fkey"     FOREIGN KEY ("tutorId")        REFERENCES "users"("id")         ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "blocked_dates"   ADD CONSTRAINT "blocked_dates_availabilityId_fkey" FOREIGN KEY ("availabilityId") REFERENCES "availabilities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "appointments"    ADD CONSTRAINT "appointments_userId_fkey"         FOREIGN KEY ("userId")         REFERENCES "users"("id")         ON UPDATE CASCADE;
ALTER TABLE "appointments"    ADD CONSTRAINT "appointments_tutorId_fkey"        FOREIGN KEY ("tutorId")        REFERENCES "users"("id")         ON UPDATE CASCADE;
ALTER TABLE "status_changes"  ADD CONSTRAINT "status_changes_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id")  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications"   ADD CONSTRAINT "notifications_userId_fkey"        FOREIGN KEY ("userId")         REFERENCES "users"("id")         ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications"   ADD CONSTRAINT "notifications_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id")  ON UPDATE CASCADE;
