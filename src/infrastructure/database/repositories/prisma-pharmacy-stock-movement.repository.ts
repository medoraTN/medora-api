import { Prisma, type PrismaClient } from "@prisma/client";
import type { PharmacyStockMovement } from "../../../domain/entities/pharmacy-stock-movement.entity";
import { InsufficientStockError } from "../../../domain/errors/insufficient-stock-error";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import type { CreatePharmacyStockMovement, PharmacyStockMovementQuery, PharmacyStockMovementRepository, PharmacyStockMovementWithItem } from "../../../domain/repositories/pharmacy-stock-movement.repository";

export class PrismaPharmacyStockMovementRepository implements PharmacyStockMovementRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreatePharmacyStockMovement): Promise<PharmacyStockMovement> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM pharmacy_items WHERE id = ${input.itemId} FOR UPDATE`;
        const item = await tx.pharmacyItem.findUnique({ where: { id: input.itemId } });
        if (!item) throw new NotFoundError("Article pharmacie");
        if (!item.isActive) throw new NotFoundError("Article pharmacie actif");
        if (input.type === "OUT" && item.quantity < input.quantity) throw new InsufficientStockError();
        await tx.pharmacyItem.update({
          where: { id: item.id },
          data: { quantity: input.type === "IN" ? { increment: input.quantity } : { decrement: input.quantity } },
        });
        return tx.pharmacyStockMovement.create({
          data: {
            itemId: input.itemId,
            userId: input.userId,
            type: input.type,
            quantity: input.quantity,
            ...(input.reason !== undefined ? { reason: input.reason } : {}),
            occurredAt: input.occurredAt,
            ...(input.comment !== undefined ? { comment: input.comment } : {}),
          },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new NotFoundError("Article ou utilisateur");
      }
      throw error;
    }
  }

  list(query: PharmacyStockMovementQuery = {}): Promise<PharmacyStockMovementWithItem[]> {
    return this.prisma.pharmacyStockMovement.findMany({
      where: {
        ...(query.itemId ? { itemId: query.itemId } : {}),
        ...(query.type ? { type: query.type } : {}),
        ...(query.dateFrom || query.dateTo ? { occurredAt: { ...(query.dateFrom ? { gte: query.dateFrom } : {}), ...(query.dateTo ? { lte: query.dateTo } : {}) } } : {}),
      },
      include: { item: { select: { name: true } } },
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
    }).then((rows) => rows.map(({ item, ...movement }) => ({ ...movement, itemName: item.name })));
  }

  async listByItem(itemId: string): Promise<PharmacyStockMovement[]> {
    const exists = await this.prisma.pharmacyItem.findUnique({ where: { id: itemId }, select: { id: true } });
    if (!exists) throw new NotFoundError("Article pharmacie");
    return this.prisma.pharmacyStockMovement.findMany({ where: { itemId }, orderBy: [{ occurredAt: "desc" }, { id: "desc" }] });
  }
}
