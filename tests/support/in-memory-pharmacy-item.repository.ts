import { randomUUID } from "node:crypto";
import { comparePharmacyStockPriority, pharmacyStockLevel, type PharmacyItem } from "../../src/domain/entities/pharmacy-item.entity";
import type { PharmacyStockMovement } from "../../src/domain/entities/pharmacy-stock-movement.entity";
import type {
  CreatePharmacyItemRecord,
  PharmacyAlertQuery,
  PharmacyItemListQuery,
  PharmacyItemRepository,
  UpdatePharmacyItemRecord,
} from "../../src/domain/repositories/pharmacy-item.repository";
import type { CreatePharmacyStockMovement, PharmacyStockMovementQuery, PharmacyStockMovementRepository, PharmacyStockMovementWithItem } from "../../src/domain/repositories/pharmacy-stock-movement.repository";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import { InsufficientStockError } from "../../src/domain/errors/insufficient-stock-error";

export class InMemoryPharmacyItemRepository implements PharmacyItemRepository {
  readonly records = new Map<string, PharmacyItem>();

  async create(record: CreatePharmacyItemRecord): Promise<PharmacyItem> {
    const now = new Date();
    const item: PharmacyItem = { ...record, id: randomUUID(), isActive: true, createdAt: now, updatedAt: now };
    this.records.set(item.id, item);
    return item;
  }

  async findById(id: string): Promise<PharmacyItem | null> {
    return this.records.get(id) ?? null;
  }

  async list(query: PharmacyItemListQuery = {}): Promise<PharmacyItem[]> {
    return [...this.records.values()]
      .filter((item) => query.active === undefined ? item.isActive : item.isActive === query.active)
      .filter((item) => !query.category || item.category === query.category)
      .filter((item) => !query.search || item.name.toLowerCase().includes(query.search.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async listAlerts(query: PharmacyAlertQuery = {}): Promise<PharmacyItem[]> {
    return [...this.records.values()]
      .filter((item) => item.isActive)
      .filter((item) => !query.category || item.category === query.category)
      .filter((item) => {
        const level = pharmacyStockLevel(item);
        if (query.stockStatus) return level === query.stockStatus;
        return level === "OUT_OF_STOCK" || level === "LOW_STOCK";
      })
      .sort(comparePharmacyStockPriority);
  }

  async update(id: string, record: UpdatePharmacyItemRecord): Promise<PharmacyItem> {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError("Article pharmacie");
    const updated = { ...item, ...record, updatedAt: new Date() };
    this.records.set(id, updated);
    return updated;
  }

  async deactivate(id: string): Promise<PharmacyItem> {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError("Article pharmacie");
    const updated = { ...item, isActive: false, updatedAt: new Date() };
    this.records.set(id, updated);
    return updated;
  }
}

export class InMemoryPharmacyStockMovementRepository implements PharmacyStockMovementRepository {
  readonly records: PharmacyStockMovement[] = [];
  constructor(private readonly items: InMemoryPharmacyItemRepository) {}

  async create(input: CreatePharmacyStockMovement): Promise<PharmacyStockMovement> {
    const item = await this.items.findById(input.itemId);
    if (!item || !item.isActive) throw new NotFoundError("Article pharmacie actif");
    if (input.type === "OUT" && item.quantity < input.quantity) throw new InsufficientStockError();
    await this.items.update(item.id, { quantity: input.type === "IN" ? item.quantity + input.quantity : item.quantity - input.quantity });
    const movement: PharmacyStockMovement = { id: randomUUID(), itemId: input.itemId, userId: input.userId, type: input.type, quantity: input.quantity, reason: input.reason ?? null, occurredAt: input.occurredAt, comment: input.comment ?? null, createdAt: new Date() };
    this.records.push(movement);
    return movement;
  }

  async list(query: PharmacyStockMovementQuery = {}): Promise<PharmacyStockMovementWithItem[]> {
    return this.records.filter((movement) => (!query.itemId || movement.itemId === query.itemId) && (!query.type || movement.type === query.type) && (!query.dateFrom || movement.occurredAt >= query.dateFrom) && (!query.dateTo || movement.occurredAt <= query.dateTo))
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime() || b.id.localeCompare(a.id))
      .map((movement) => ({ ...movement, itemName: this.items.records.get(movement.itemId)?.name ?? "" }));
  }

  async listByItem(itemId: string): Promise<PharmacyStockMovement[]> {
    if (!(await this.items.findById(itemId))) throw new NotFoundError("Article pharmacie");
    return this.records.filter((movement) => movement.itemId === itemId).sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
  }
}
