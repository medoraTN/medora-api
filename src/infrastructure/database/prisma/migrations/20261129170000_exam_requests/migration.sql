-- CreateEnum
CREATE TYPE "ExamType" AS ENUM ('BIOLOGY', 'RADIOLOGY', 'ULTRASOUND', 'CT', 'MRI', 'OTHER');

-- CreateEnum
CREATE TYPE "ExamPriority" AS ENUM ('ROUTINE', 'URGENT', 'STAT');

-- CreateEnum
CREATE TYPE "ExamStatus" AS ENUM ('REQUESTED', 'SCHEDULED', 'IN_PROGRESS', 'RESULT_AVAILABLE', 'CANCELLED');

-- CreateTable
CREATE TABLE "exam_requests" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "type" "ExamType" NOT NULL,
    "description" TEXT NOT NULL,
    "requested_at" TIMESTAMP(3) NOT NULL,
    "priority" "ExamPriority" NOT NULL DEFAULT 'ROUTINE',
    "status" "ExamStatus" NOT NULL DEFAULT 'REQUESTED',
    "result_note" TEXT,
    "result_link" TEXT,
    "scheduled_at" TIMESTAMP(3),
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exam_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exam_requests_patient_id_requested_at_idx" ON "exam_requests"("patient_id", "requested_at");

-- CreateIndex
CREATE INDEX "exam_requests_status_requested_at_idx" ON "exam_requests"("status", "requested_at");

-- CreateIndex
CREATE INDEX "exam_requests_scheduled_at_idx" ON "exam_requests"("scheduled_at");

-- AddForeignKey
ALTER TABLE "exam_requests" ADD CONSTRAINT "exam_requests_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_requests" ADD CONSTRAINT "exam_requests_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
