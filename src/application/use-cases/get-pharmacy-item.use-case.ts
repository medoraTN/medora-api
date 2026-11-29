import { NotFoundError } from "../../domain/errors/not-found-error";
import type { PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";

export class GetPharmacyItemUseCase {
  constructor(private readonly items: PharmacyItemRepository) {}

  async execute(id: string) {
    const item = await this.items.findById(id);
    if (!item) throw new NotFoundError("Article pharmacie");
    return item;
  }
}
