import type { PharmacyItemRepository } from "../../domain/repositories/pharmacy-item.repository";
import type { CreatePharmacyItemDto } from "../dto/create-pharmacy-item.dto";

export class CreatePharmacyItemUseCase {
  constructor(private readonly items: PharmacyItemRepository) {}

  execute(input: CreatePharmacyItemDto) {
    return this.items.create({ ...input, name: input.name.trim(), unit: input.unit.trim() });
  }
}
