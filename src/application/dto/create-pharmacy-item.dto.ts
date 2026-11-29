import type { PharmacyItemCategory } from "../../domain/entities/pharmacy-item.entity";

export interface CreatePharmacyItemDto {
  name: string;
  category: PharmacyItemCategory;
  unit: string;
  quantity: number;
  alertThreshold: number;
}
