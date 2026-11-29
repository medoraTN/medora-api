import { DeactivatePharmacyItemUseCase } from "../../../src/application/use-cases/deactivate-pharmacy-item.use-case";
import { CreatePharmacyItemUseCase } from "../../../src/application/use-cases/create-pharmacy-item.use-case";
import { GetPharmacyItemUseCase } from "../../../src/application/use-cases/get-pharmacy-item.use-case";
import { ListPharmacyAlertsUseCase } from "../../../src/application/use-cases/list-pharmacy-alerts.use-case";
import { ListPharmacyItemsUseCase } from "../../../src/application/use-cases/list-pharmacy-items.use-case";
import { UpdatePharmacyItemUseCase } from "../../../src/application/use-cases/update-pharmacy-item.use-case";
import { pharmacyStockLevel } from "../../../src/domain/entities/pharmacy-item.entity";
import { NotFoundError } from "../../../src/domain/errors/not-found-error";
import { InMemoryPharmacyItemRepository } from "../../support/in-memory-pharmacy-item.repository";
import { InMemoryPharmacyStockMovementRepository } from "../../support/in-memory-pharmacy-item.repository";
import { CreatePharmacyStockMovementUseCase } from "../../../src/application/use-cases/create-pharmacy-stock-movement.use-case";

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
await expect(
  new UpdatePharmacyItemUseCase(repository).execute(item.id, {
    quantity: 0,
  }),
).rejects.toThrow(
  "La quantité doit être modifiée via un mouvement de stock.",
);
    await expect(new UpdatePharmacyItemUseCase(repository).execute(item.id, { name: "  Acetaminophen " })).resolves.toMatchObject({ name: "Acetaminophen" });
    await expect(new GetPharmacyItemUseCase(repository).execute("missing")).rejects.toBeInstanceOf(NotFoundError);
  });

  it("records stock entries and issues, blocks overselling, and lists filtered history", async () => {
    const repository = new InMemoryPharmacyItemRepository();
    const movements = new InMemoryPharmacyStockMovementRepository(repository);
    const item = await new CreatePharmacyItemUseCase(repository).execute({ ...record, quantity: 8 });
    const createMovement = new CreatePharmacyStockMovementUseCase(movements, repository);
    const issued = await createMovement.execute({ itemId: item.id, type: "OUT", quantity: 3, reason: "DISPENSING", occurredAt: new Date("2026-11-20T10:00:00Z") }, "actor-1");
    expect(issued).toMatchObject({ userId: "actor-1", type: "OUT", quantity: 3, reason: "DISPENSING" });
    await createMovement.execute({ itemId: item.id, type: "IN", quantity: 2, occurredAt: new Date("2026-11-21T10:00:00Z") }, "actor-1");
    await expect(repository.findById(item.id)).resolves.toMatchObject({ quantity: 7 });
    await expect(createMovement.execute({ itemId: item.id, type: "OUT", quantity: 9, reason: "LOSS", occurredAt: new Date() }, "actor-1")).rejects.toMatchObject({ code: "INSUFFICIENT_STOCK" });
    await expect(movements.list({ itemId: item.id, type: "OUT" })).resolves.toHaveLength(1);
    await expect(movements.listByItem(item.id)).resolves.toHaveLength(2);
  });

  it("does not allow changing quantity through catalogue edits", async () => {
    const repository = new InMemoryPharmacyItemRepository();
    const item = await new CreatePharmacyItemUseCase(repository).execute({ ...record, quantity: 7 });
    await expect(new UpdatePharmacyItemUseCase(repository).execute(item.id, { quantity: 0 })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(repository.findById(item.id)).resolves.toMatchObject({ quantity: 7 });
  });

  it("lists stock alerts by priority and supports category/status filters", async () => {
    const repository = new InMemoryPharmacyItemRepository();
    const create = new CreatePharmacyItemUseCase(repository);
    const alerts = new ListPharmacyAlertsUseCase(repository);
    await create.execute({ name: "In stock", category: "MEDICATION", unit: "boîte", quantity: 20, alertThreshold: 5 });
    const low = await create.execute({ name: "Low stock", category: "MEDICATION", unit: "boîte", quantity: 3, alertThreshold: 5 });
    const out = await create.execute({ name: "Out stock", category: "CONSUMABLE", unit: "paquet", quantity: 0, alertThreshold: 2 });
    const inactive = await create.execute({ name: "Inactive low", category: "MEDICATION", unit: "boîte", quantity: 1, alertThreshold: 5 });
    await new DeactivatePharmacyItemUseCase(repository).execute(inactive.id);

    const defaultAlerts = await alerts.execute();
    expect(defaultAlerts.map((item) => item.id)).toEqual([out.id, low.id]);
    expect(defaultAlerts.every((item) => pharmacyStockLevel(item) !== "IN_STOCK")).toBe(true);

    await expect(alerts.execute({ stockStatus: "OUT_OF_STOCK" })).resolves.toEqual([expect.objectContaining({ id: out.id })]);
    await expect(alerts.execute({ stockStatus: "LOW_STOCK" })).resolves.toEqual([expect.objectContaining({ id: low.id })]);
    await expect(alerts.execute({ stockStatus: "IN_STOCK" })).resolves.toEqual([expect.objectContaining({ name: "In stock" })]);
    await expect(alerts.execute({ category: "CONSUMABLE" })).resolves.toEqual([expect.objectContaining({ id: out.id })]);
  });
});
