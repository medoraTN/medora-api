CREATE TYPE "OperatingRoomStatus" AS ENUM ('AVAILABLE', 'OCCUPIED', 'PREPARING', 'CLEANING', 'MAINTENANCE');
CREATE TYPE "InterventionStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE "InterventionHistoryAction" AS ENUM ('CREATED', 'UPDATED', 'STATUS_CHANGED', 'CANCELLED');

CREATE TABLE "operating_rooms" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "status" "OperatingRoomStatus" NOT NULL DEFAULT 'AVAILABLE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "operating_rooms_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "operating_rooms_name_key" ON "operating_rooms"("name");
CREATE INDEX "operating_rooms_status_idx" ON "operating_rooms"("status");

CREATE TABLE "surgical_interventions" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "operating_room_id" TEXT NOT NULL,
    "surgeon" TEXT NOT NULL,
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "status" "InterventionStatus" NOT NULL DEFAULT 'PLANNED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "surgical_interventions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "surgical_interventions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "surgical_interventions_operating_room_id_fkey" FOREIGN KEY ("operating_room_id") REFERENCES "operating_rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "surgical_interventions_duration_minutes_check" CHECK ("duration_minutes" > 0)
);
CREATE INDEX "surgical_interventions_operating_room_id_scheduled_at_status_idx" ON "surgical_interventions"("operating_room_id", "scheduled_at", "status");
CREATE INDEX "surgical_interventions_patient_id_scheduled_at_idx" ON "surgical_interventions"("patient_id", "scheduled_at");

CREATE TABLE "surgical_intervention_history" (
    "id" TEXT NOT NULL,
    "intervention_id" TEXT NOT NULL,
    "action" "InterventionHistoryAction" NOT NULL,
    "snapshot" JSONB NOT NULL,
    "actor_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "surgical_intervention_history_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "surgical_intervention_history_intervention_id_fkey" FOREIGN KEY ("intervention_id") REFERENCES "surgical_interventions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "surgical_intervention_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "surgical_intervention_history_intervention_id_created_at_idx" ON "surgical_intervention_history"("intervention_id", "created_at");
