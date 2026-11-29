import { randomUUID } from "node:crypto";
import type { PharmacyItem } from "../../src/domain/entities/pharmacy-item.entity";
import type {
  CreatePharmacyItemRecord,
  PharmacyItemListQuery,
  PharmacyItemRepository,
  UpdatePharmacyItemRecord,
} from "../../src/domain/repositories/pharmacy-item.repository";
import { NotFoundError } from "../../src/domain/errors/not-found-error";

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
