-- CreateEnum
CREATE TYPE "PharmacyMovementType" AS ENUM ('IN', 'OUT');

-- CreateEnum
CREATE TYPE "PharmacyMovementReason" AS ENUM ('USAGE', 'DISPENSING', 'LOSS', 'RETURN', 'CORRECTION');

-- CreateTable
CREATE TABLE "pharmacy_stock_movements" (
    "id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "PharmacyMovementType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reason" "PharmacyMovementReason",
    "occurred_at" TIMESTAMP(3) NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pharmacy_stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pharmacy_stock_movements_item_id_occurred_at_idx" ON "pharmacy_stock_movements"("item_id", "occurred_at");

-- CreateIndex
CREATE INDEX "pharmacy_stock_movements_type_occurred_at_idx" ON "pharmacy_stock_movements"("type", "occurred_at");

-- CreateIndex
CREATE INDEX "pharmacy_stock_movements_user_id_occurred_at_idx" ON "pharmacy_stock_movements"("user_id", "occurred_at");

-- AddForeignKey
ALTER TABLE "pharmacy_stock_movements" ADD CONSTRAINT "pharmacy_stock_movements_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "pharmacy_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_stock_movements" ADD CONSTRAINT "pharmacy_stock_movements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
