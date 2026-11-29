import type { PharmacyAlertQuery, PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";

export class ListPharmacyAlertsUseCase {
  constructor(private readonly items: PharmacyItemRepository) {}

  execute(query: PharmacyAlertQuery = {}) {
    return this.items.listAlerts({
      ...(query.category !== undefined ? { category: query.category } : {}),
      ...(query.stockStatus !== undefined ? { stockStatus: query.stockStatus } : {}),
    });
  }
}
