-- CreateEnum
CREATE TYPE "ReservationServiceType" AS ENUM ('CONSULTATION', 'EXAM', 'LAB', 'IMAGING', 'OR');

-- CreateEnum
CREATE TYPE "ReservationHistoryAction" AS ENUM ('CREATED', 'UPDATED', 'RESCHEDULED', 'STATUS_CHANGED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "ReservationStatus" ADD VALUE 'IN_PROGRESS';
ALTER TYPE "ReservationStatus" ADD VALUE 'POSTPONED';

-- AlterTable
ALTER TABLE "reservations"
  ADD COLUMN "service_type" "ReservationServiceType",
  ADD COLUMN "room_id" TEXT,
  ADD COLUMN "cancel_reason" TEXT,
  ADD COLUMN "previous_scheduled_at" TIMESTAMP(3);

-- Backfill existing rows as consultations before making service_type required.
UPDATE "reservations"
SET "service_type" = 'CONSULTATION'
WHERE "service_type" IS NULL;

ALTER TABLE "reservations"
  ALTER COLUMN "service_type" SET NOT NULL;

-- CreateTable
CREATE TABLE "reservation_history" (
    "id" TEXT NOT NULL,
    "reservation_id" TEXT NOT NULL,
    "action" "ReservationHistoryAction" NOT NULL,
    "snapshot" JSONB NOT NULL,
    "actor_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reservation_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reservations_service_type_scheduled_at_idx" ON "reservations"("service_type", "scheduled_at");
CREATE INDEX "reservations_room_id_scheduled_at_idx" ON "reservations"("room_id", "scheduled_at");
CREATE INDEX "reservation_history_reservation_id_created_at_idx" ON "reservation_history"("reservation_id", "created_at");

-- AddForeignKey
ALTER TABLE "reservations"
  ADD CONSTRAINT "reservations_room_id_fkey"
  FOREIGN KEY ("room_id") REFERENCES "operating_rooms"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "reservation_history"
  ADD CONSTRAINT "reservation_history_reservation_id_fkey"
  FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reservation_history"
  ADD CONSTRAINT "reservation_history_actor_user_id_fkey"
  FOREIGN KEY ("actor_user_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
