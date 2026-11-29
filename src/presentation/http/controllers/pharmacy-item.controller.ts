import type { Request, Response } from "express";
import type { CreatePharmacyItemUseCase } from "../../../application/use-cases/create-pharmacy-item.use-case";
import type { DeactivatePharmacyItemUseCase } from "../../../application/use-cases/deactivate-pharmacy-item.use-case";
import type { GetPharmacyItemUseCase } from "../../../application/use-cases/get-pharmacy-item.use-case";
import type { ListPharmacyAlertsUseCase } from "../../../application/use-cases/list-pharmacy-alerts.use-case";
import type { ListPharmacyItemsUseCase } from "../../../application/use-cases/list-pharmacy-items.use-case";
import type { UpdatePharmacyItemUseCase } from "../../../application/use-cases/update-pharmacy-item.use-case";
import { createPharmacyItemSchema, listPharmacyAlertsSchema, listPharmacyItemsSchema, pharmacyItemIdSchema, updatePharmacyItemSchema } from "../validators/pharmacy-item.validator";

export class PharmacyItemController {
  constructor(
    private readonly createItem: CreatePharmacyItemUseCase,
    private readonly listItems: ListPharmacyItemsUseCase,
    private readonly listAlerts: ListPharmacyAlertsUseCase,
    private readonly getItem: GetPharmacyItemUseCase,
    private readonly updateItem: UpdatePharmacyItemUseCase,
    private readonly deactivateItem: DeactivatePharmacyItemUseCase,
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const item = await this.createItem.execute(createPharmacyItemSchema.parse(req.body));
    res.status(201).json({ item });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const parsed = listPharmacyItemsSchema.parse(req.query);
    const items = await this.listItems.execute({
      ...(parsed.search !== undefined ? { search: parsed.search } : {}),
      ...(parsed.category !== undefined ? { category: parsed.category } : {}),
      ...(parsed.active !== undefined ? { active: parsed.active } : {}),
    });
    res.status(200).json({ items });
  };

  alerts = async (req: Request, res: Response): Promise<void> => {
    const parsed = listPharmacyAlertsSchema.parse(req.query);
    const items = await this.listAlerts.execute({
      ...(parsed.category !== undefined ? { category: parsed.category } : {}),
      ...(parsed.stockStatus !== undefined ? { stockStatus: parsed.stockStatus } : {}),
    });
    res.status(200).json({ items });
  };

  get = async (req: Request, res: Response): Promise<void> => {
    const { id } = pharmacyItemIdSchema.parse(req.params);
    const item = await this.getItem.execute(id);
    res.status(200).json({ item });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = pharmacyItemIdSchema.parse(req.params);
    const parsed = updatePharmacyItemSchema.parse(req.body);
    const item = await this.updateItem.execute(id, {
      ...(parsed.name !== undefined ? { name: parsed.name } : {}),
      ...(parsed.category !== undefined ? { category: parsed.category } : {}),
      ...(parsed.unit !== undefined ? { unit: parsed.unit } : {}),
      ...(parsed.quantity !== undefined ? { quantity: parsed.quantity } : {}),
      ...(parsed.alertThreshold !== undefined ? { alertThreshold: parsed.alertThreshold } : {}),
    });
    res.status(200).json({ item });
  };

  deactivate = async (req: Request, res: Response): Promise<void> => {
    const { id } = pharmacyItemIdSchema.parse(req.params);
    const item = await this.deactivateItem.execute(id);
    res.status(200).json({ item });
  };
}
