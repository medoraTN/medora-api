import { DeactivatePharmacyItemUseCase } from "../../../src/application/use-cases/deactivate-pharmacy-item.use-case";
import { CreatePharmacyItemUseCase } from "../../../src/application/use-cases/create-pharmacy-item.use-case";
import { GetPharmacyItemUseCase } from "../../../src/application/use-cases/get-pharmacy-item.use-case";
import { ListPharmacyItemsUseCase } from "../../../src/application/use-cases/list-pharmacy-items.use-case";
import { UpdatePharmacyItemUseCase } from "../../../src/application/use-cases/update-pharmacy-item.use-case";
import { pharmacyStockLevel } from "../../../src/domain/entities/pharmacy-item.entity";
import { NotFoundError } from "../../../src/domain/errors/not-found-error";
import { InMemoryPharmacyItemRepository } from "../../support/in-memory-pharmacy-item.repository";

describe("pharmacy item use cases", () => {
  const record = { name: " Paracétamol ", category: "MEDICATION" as const, unit: " boîte ", quantity: 4, alertThreshold: 5 };

  it("creates normalized catalogue items and calculates stock levels", async () => {
    const repository = new InMemoryPharmacyItemRepository();
    const item = await new CreatePharmacyItemUseCase(repository).execute(record);
    expect(item).toMatchObject({ name: "Paracétamol", unit: "boîte", isActive: true });
    expect(pharmacyStockLevel(item)).toBe("LOW_STOCK");
    expect(pharmacyStockLevel({ quantity: 0, alertThreshold: 0 })).toBe("OUT_OF_STOCK");
    expect(pharmacyStockLevel({ quantity: 6, alertThreshold: 5 })).toBe("IN_STOCK");
  });

  it("searches and filters by name/category and hides inactive items by default", async () => {
    const repository = new InMemoryPharmacyItemRepository();
    const created = await new CreatePharmacyItemUseCase(repository).execute(record);
    await new CreatePharmacyItemUseCase(repository).execute({ ...record, name: "Compresses", category: "CONSUMABLE" });
    await new DeactivatePharmacyItemUseCase(repository).execute(created.id);
    await expect(new ListPharmacyItemsUseCase(repository).execute({ search: "compress", category: "CONSUMABLE" })).resolves.toHaveLength(1);
    await expect(new ListPharmacyItemsUseCase(repository).execute()).resolves.toHaveLength(1);
    await expect(new ListPharmacyItemsUseCase(repository).execute({ active: false })).resolves.toHaveLength(1);
  });

  it("updates items and returns not found for missing records", async () => {
    const repository = new InMemoryPharmacyItemRepository();
    const item = await new CreatePharmacyItemUseCase(repository).execute(record);
    await expect(new UpdatePharmacyItemUseCase(repository).execute(item.id, { quantity: 0 })).resolves.toMatchObject({ quantity: 0 });
    await expect(new UpdatePharmacyItemUseCase(repository).execute(item.id, { name: "  Acetaminophen " })).resolves.toMatchObject({ name: "Acetaminophen" });
    await expect(new GetPharmacyItemUseCase(repository).execute("missing")).rejects.toBeInstanceOf(NotFoundError);
  });
});
