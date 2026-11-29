import { Prisma, type PrismaClient } from "@prisma/client";
import {
  comparePharmacyStockPriority,
  pharmacyStockLevel,
  type PharmacyItem,
} from "../../../domain/entities/pharmacy-item.entity";
import type {
  CreatePharmacyItemRecord,
  PharmacyAlertQuery,
  PharmacyItemListQuery,
  PharmacyItemRepository,
  UpdatePharmacyItemRecord,
} from "../../../domain/repositories/pharmacy-item.repository";
import { NotFoundError } from "../../../domain/errors/not-found-error";

export class PrismaPharmacyItemRepository implements PharmacyItemRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(record: CreatePharmacyItemRecord): Promise<PharmacyItem> {
    return this.prisma.pharmacyItem.create({ data: record });
  }

  findById(id: string): Promise<PharmacyItem | null> {
    return this.prisma.pharmacyItem.findUnique({ where: { id } });
  }

  list(query: PharmacyItemListQuery = {}): Promise<PharmacyItem[]> {
    const where: Prisma.PharmacyItemWhereInput = {
      ...(query.active !== undefined ? { isActive: query.active } : { isActive: true }),
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: "insensitive" } }
        : {}),
    };
    return this.prisma.pharmacyItem.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }] });
  }

  async listAlerts(query: PharmacyAlertQuery = {}): Promise<PharmacyItem[]> {
    const items = await this.prisma.pharmacyItem.findMany({
      where: {
        isActive: true,
        ...(query.category ? { category: query.category } : {}),
      },
    });
    return items
      .filter((item) => {
        const level = pharmacyStockLevel(item);
        if (query.stockStatus) return level === query.stockStatus;
        return level === "OUT_OF_STOCK" || level === "LOW_STOCK";
      })
      .sort(comparePharmacyStockPriority);
  }

  async update(id: string, record: UpdatePharmacyItemRecord): Promise<PharmacyItem> {
    try {
      return await this.prisma.pharmacyItem.update({ where: { id }, data: record });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new NotFoundError("Article pharmacie");
      }
      throw error;
    }
  }

  async deactivate(id: string): Promise<PharmacyItem> {
    try {
      return await this.prisma.pharmacyItem.update({ where: { id }, data: { isActive: false } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new NotFoundError("Article pharmacie");
      }
      throw error;
    }
  }
}
