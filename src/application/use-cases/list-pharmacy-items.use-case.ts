import type { PharmacyItemListQuery, PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";

export class ListPharmacyItemsUseCase {
  constructor(private readonly items: PharmacyItemRepository) {}

  execute(query: PharmacyItemListQuery = {}) {
    return this.items.list({
      ...(query.search !== undefined ? { search: query.search.trim() } : {}),
      ...(query.category !== undefined ? { category: query.category } : {}),
      ...(query.active !== undefined ? { active: query.active } : {}),
    });
  }
}
