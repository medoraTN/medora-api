import type { Request, Response } from "express";
import type { CreatePharmacyStockMovementUseCase } from "../../../application/use-cases/create-pharmacy-stock-movement.use-case";
import type { ListPharmacyItemMovementsUseCase } from "../../../application/use-cases/list-pharmacy-item-movements.use-case";
import type { ListPharmacyStockMovementsUseCase } from "../../../application/use-cases/list-pharmacy-stock-movements.use-case";
import { UnauthenticatedError } from "../../../domain/errors/auth-errors";
import { createPharmacyMovementSchema, listPharmacyMovementsSchema, pharmacyMovementItemParamsSchema } from "../validators/pharmacy-stock-movement.validator";

export class PharmacyStockMovementController {
  constructor(private readonly createMovement: CreatePharmacyStockMovementUseCase, private readonly listMovements: ListPharmacyStockMovementsUseCase, private readonly listItemMovements: ListPharmacyItemMovementsUseCase) {}
  create = async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) throw new UnauthenticatedError();
    const parsed = createPharmacyMovementSchema.parse(req.body);
    const movement = await this.createMovement.execute({
      itemId: parsed.itemId,
      type: parsed.type,
      quantity: parsed.quantity,
      occurredAt: parsed.occurredAt,
      ...(parsed.reason !== undefined ? { reason: parsed.reason } : {}),
      ...(parsed.comment !== undefined ? { comment: parsed.comment } : {}),
    }, req.auth.userId);
    res.status(201).json({ movement });
  };
  list = async (req: Request, res: Response): Promise<void> => {
    const query = listPharmacyMovementsSchema.parse(req.query);
    const items = await this.listMovements.execute({
      ...(query.itemId !== undefined ? { itemId: query.itemId } : {}),
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.dateFrom !== undefined ? { dateFrom: query.dateFrom } : {}),
      ...(query.dateTo !== undefined ? { dateTo: query.dateTo } : {}),
    });
    res.status(200).json({ items });
  };
  listForItem = async (req: Request, res: Response): Promise<void> => {
    const { id } = pharmacyMovementItemParamsSchema.parse(req.params);
    res.status(200).json({ items: await this.listItemMovements.execute(id) });
  };
}
