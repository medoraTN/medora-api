-- CreateEnum
CREATE TYPE "PharmacyItemCategory" AS ENUM ('MEDICATION', 'CONSUMABLE', 'EQUIPMENT');

-- CreateTable
CREATE TABLE "pharmacy_items" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "PharmacyItemCategory" NOT NULL,
    "unit" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "alert_threshold" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pharmacy_items_name_idx" ON "pharmacy_items"("name");

-- CreateIndex
CREATE INDEX "pharmacy_items_category_is_active_idx" ON "pharmacy_items"("category", "is_active");
