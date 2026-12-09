-- Migration: Add WeddingRsvp table, WeddingAttendance enum, and optional gifUrl column

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'WeddingAttendance') THEN
        CREATE TYPE "WeddingAttendance" AS ENUM ('HADIR', 'TIDAK_HADIR', 'RAGU');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "WeddingRsvp" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "attendance" "WeddingAttendance" NOT NULL DEFAULT 'HADIR',
    "guestCount" INTEGER NOT NULL DEFAULT 1,
    "message" TEXT NOT NULL,
    "gifUrl" TEXT,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeddingRsvp_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "WeddingRsvp"
ADD COLUMN IF NOT EXISTS "gifUrl" TEXT;

CREATE INDEX IF NOT EXISTS "WeddingRsvp_attendance_isVisible_idx" ON "WeddingRsvp"("attendance", "isVisible");
CREATE INDEX IF NOT EXISTS "WeddingRsvp_createdAt_idx" ON "WeddingRsvp"("createdAt");
