export const PHARMACY_ITEM_CATEGORIES = ["MEDICATION", "CONSUMABLE", "EQUIPMENT"] as const;
export type PharmacyItemCategory = (typeof PHARMACY_ITEM_CATEGORIES)[number];

export const PHARMACY_STOCK_LEVELS = ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"] as const;
export type PharmacyStockLevel = (typeof PHARMACY_STOCK_LEVELS)[number];

export interface PharmacyItem {
  id: string;
  name: string;
  category: PharmacyItemCategory;
  unit: string;
  quantity: number;
  alertThreshold: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function pharmacyStockLevel(item: Pick<PharmacyItem, "quantity" | "alertThreshold">): PharmacyStockLevel {
  if (item.quantity === 0) return "OUT_OF_STOCK";
  if (item.quantity <= item.alertThreshold) return "LOW_STOCK";
  return "IN_STOCK";
}
