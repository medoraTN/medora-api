import { NotFoundError } from "../../domain/errors/not-found-error";
import type { PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";

export class DeactivatePharmacyItemUseCase {
  constructor(private readonly items: PharmacyItemRepository) {}

  async execute(id: string) {
    if (!(await this.items.findById(id))) throw new NotFoundError("Article pharmacie");
    return this.items.deactivate(id);
  }
}
