import { NotFoundError } from "../../domain/errors/not-found-error";
import type { PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";
import type { PharmacyStockMovementRepository } from "../../domain/repositories/pharmacy-stock-movement.repository";

export class ListPharmacyItemMovementsUseCase {
  constructor(private readonly movements: PharmacyStockMovementRepository, private readonly items: PharmacyItemRepository) {}
  async execute(itemId: string) {
    if (!(await this.items.findById(itemId))) throw new NotFoundError("Article pharmacie");
    return this.movements.listByItem(itemId);
  }
}
