-- CreateEnum
CREATE TYPE "OrInterventionStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "or_interventions" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "room_name" TEXT NOT NULL,
    "surgeon" TEXT NOT NULL,
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "status" "OrInterventionStatus" NOT NULL DEFAULT 'PLANNED',
    "internal_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "or_interventions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "or_interventions_scheduled_at_status_idx" ON "or_interventions"("scheduled_at", "status");

-- CreateIndex
CREATE INDEX "or_interventions_patient_id_scheduled_at_idx" ON "or_interventions"("patient_id", "scheduled_at");

-- AddForeignKey
ALTER TABLE "or_interventions" ADD CONSTRAINT "or_interventions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
