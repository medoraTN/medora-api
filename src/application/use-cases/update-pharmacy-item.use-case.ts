import { NotFoundError } from "../../domain/errors/not-found-error";
import type { PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";
import type { UpdatePharmacyItemDto } from "../dto/update-pharmacy-item.dto";
import { ValidationError } from "../../domain/errors/domain-error";

export class UpdatePharmacyItemUseCase {
  constructor(private readonly items: PharmacyItemRepository) {}

  async execute(id: string, input: UpdatePharmacyItemDto) {
    if (input.quantity !== undefined) {
      throw new ValidationError("La quantité doit être modifiée via un mouvement de stock.", [
        { field: "quantity", message: "Utilisez un mouvement IN ou OUT pour ajuster le stock." },
      ]);
    }
    if (!(await this.items.findById(id))) throw new NotFoundError("Article pharmacie");
    return this.items.update(id, {
      ...input,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.unit !== undefined ? { unit: input.unit.trim() } : {}),
    });
  }
}
