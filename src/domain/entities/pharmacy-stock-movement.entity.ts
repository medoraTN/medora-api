export const PHARMACY_MOVEMENT_TYPES = ["IN", "OUT"] as const;
export type PharmacyMovementType = (typeof PHARMACY_MOVEMENT_TYPES)[number];

export const PHARMACY_MOVEMENT_REASONS = ["USAGE", "DISPENSING", "LOSS", "RETURN", "CORRECTION"] as const;
export type PharmacyMovementReason = (typeof PHARMACY_MOVEMENT_REASONS)[number];

export interface PharmacyStockMovement {
  id: string;
  itemId: string;
  userId: string;
  type: PharmacyMovementType;
  quantity: number;
  reason: PharmacyMovementReason | null;
  occurredAt: Date;
  comment: string | null;
  createdAt: Date;
}
