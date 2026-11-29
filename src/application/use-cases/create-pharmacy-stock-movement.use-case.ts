import { NotFoundError } from "../../domain/errors/not-found-error";
import type { PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";
import type { PharmacyStockMovementRepository } from "../../domain/repositories/pharmacy-stock-movement.repository";
import type { CreatePharmacyStockMovementDto } from "../dto/create-pharmacy-stock-movement.dto";

export class CreatePharmacyStockMovementUseCase {
  constructor(private readonly movements: PharmacyStockMovementRepository, private readonly items: PharmacyItemRepository) {}

  async execute(input: CreatePharmacyStockMovementDto, userId: string) {
    if (!(await this.items.findById(input.itemId))) throw new NotFoundError("Article pharmacie");
    return this.movements.create({ ...input, userId, ...(input.comment !== undefined ? { comment: input.comment.trim() } : {}) });
  }
}
