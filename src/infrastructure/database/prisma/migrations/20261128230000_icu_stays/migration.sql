-- CreateEnum
CREATE TYPE "IcuCondition" AS ENUM ('STABLE', 'WATCH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "IcuStayEvent" AS ENUM ('ADMITTED', 'DISCHARGED', 'CONDITION_CHANGED', 'NOTES_UPDATED');

-- CreateTable
CREATE TABLE "icu_stays" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "bed_id" TEXT NOT NULL,
    "condition" "IcuCondition" NOT NULL DEFAULT 'STABLE',
    "internal_notes" TEXT,
    "admitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "discharged_at" TIMESTAMP(3),
    "admitted_by_id" TEXT NOT NULL,
    "discharged_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "icu_stays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "icu_stay_history" (
    "id" TEXT NOT NULL,
    "stay_id" TEXT NOT NULL,
    "event" "IcuStayEvent" NOT NULL,
    "previous_condition" "IcuCondition",
    "condition" "IcuCondition",
    "notes" TEXT,
    "actor_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "icu_stay_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "icu_stays_patient_id_discharged_at_idx" ON "icu_stays"("patient_id", "discharged_at");

-- CreateIndex
CREATE INDEX "icu_stays_bed_id_discharged_at_idx" ON "icu_stays"("bed_id", "discharged_at");

-- CreateIndex
CREATE INDEX "icu_stays_discharged_at_admitted_at_idx" ON "icu_stays"("discharged_at", "admitted_at");

-- CreateIndex
CREATE INDEX "icu_stay_history_stay_id_created_at_idx" ON "icu_stay_history"("stay_id", "created_at");

-- AddForeignKey
ALTER TABLE "icu_stays" ADD CONSTRAINT "icu_stays_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "icu_stays" ADD CONSTRAINT "icu_stays_bed_id_fkey" FOREIGN KEY ("bed_id") REFERENCES "beds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "icu_stays" ADD CONSTRAINT "icu_stays_admitted_by_id_fkey" FOREIGN KEY ("admitted_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "icu_stays" ADD CONSTRAINT "icu_stays_discharged_by_id_fkey" FOREIGN KEY ("discharged_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "icu_stay_history" ADD CONSTRAINT "icu_stay_history_stay_id_fkey" FOREIGN KEY ("stay_id") REFERENCES "icu_stays"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "icu_stay_history" ADD CONSTRAINT "icu_stay_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
