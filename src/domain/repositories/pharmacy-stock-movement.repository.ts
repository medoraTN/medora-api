import type { PharmacyMovementReason, PharmacyMovementType, PharmacyStockMovement } from "../entities/pharmacy-stock-movement.entity";

export interface CreatePharmacyStockMovement {
  itemId: string;
  userId: string;
  type: PharmacyMovementType;
  quantity: number;
  reason?: PharmacyMovementReason;
  occurredAt: Date;
  comment?: string;
}

export interface PharmacyStockMovementQuery {
  itemId?: string;
  type?: PharmacyMovementType;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface PharmacyStockMovementWithItem extends PharmacyStockMovement {
  itemName: string;
}

export interface PharmacyStockMovementRepository {
  create(input: CreatePharmacyStockMovement): Promise<PharmacyStockMovement>;
  list(query?: PharmacyStockMovementQuery): Promise<PharmacyStockMovementWithItem[]>;
  listByItem(itemId: string): Promise<PharmacyStockMovement[]>;
}
