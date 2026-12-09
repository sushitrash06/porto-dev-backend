-- CreateEnum
CREATE TYPE "WeddingAttendance" AS ENUM ('HADIR', 'TIDAK_HADIR', 'RAGU');

-- CreateTable
CREATE TABLE "WeddingRsvp" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "attendance" "WeddingAttendance" NOT NULL DEFAULT 'HADIR',
    "guestCount" INTEGER NOT NULL DEFAULT 1,
    "message" TEXT NOT NULL,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeddingRsvp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WeddingRsvp_attendance_isVisible_idx" ON "WeddingRsvp"("attendance", "isVisible");

-- CreateIndex
CREATE INDEX "WeddingRsvp_createdAt_idx" ON "WeddingRsvp"("createdAt");
