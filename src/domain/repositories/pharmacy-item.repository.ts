import type { PharmacyItem, PharmacyItemCategory } from "../entities/pharmacy-item.entity";

export type CreatePharmacyItemRecord = Pick<PharmacyItem, "name" | "category" | "unit" | "quantity" | "alertThreshold">;
export type UpdatePharmacyItemRecord = Partial<CreatePharmacyItemRecord>;

export interface PharmacyItemListQuery {
  search?: string;
  category?: PharmacyItemCategory;
  active?: boolean;
}

export interface PharmacyItemRepository {
  create(record: CreatePharmacyItemRecord): Promise<PharmacyItem>;
  findById(id: string): Promise<PharmacyItem | null>;
  list(query?: PharmacyItemListQuery): Promise<PharmacyItem[]>;
  update(id: string, record: UpdatePharmacyItemRecord): Promise<PharmacyItem>;
  deactivate(id: string): Promise<PharmacyItem>;
}
