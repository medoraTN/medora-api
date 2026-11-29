import type { PharmacyMovementReason, PharmacyMovementType } from "../../domain/entities/pharmacy-stock-movement.entity";

export interface CreatePharmacyStockMovementDto {
  itemId: string;
  type: PharmacyMovementType;
  quantity: number;
  reason?: PharmacyMovementReason;
  occurredAt: Date;
  comment?: string;
}
