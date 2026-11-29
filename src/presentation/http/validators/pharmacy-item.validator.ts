import { z } from "zod";
import { PHARMACY_ITEM_CATEGORIES, PHARMACY_STOCK_LEVELS } from "../../../domain/entities/pharmacy-item.entity";

const nonNegativeInteger = z.number().int().min(0);

export const createPharmacyItemSchema = z.object({
  name: z.string().trim().min(1).max(160),
  category: z.enum(PHARMACY_ITEM_CATEGORIES),
  unit: z.string().trim().min(1).max(40),
  quantity: nonNegativeInteger,
  alertThreshold: nonNegativeInteger,
}).strict();

export const updatePharmacyItemSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  category: z.enum(PHARMACY_ITEM_CATEGORIES).optional(),
  unit: z.string().trim().min(1).max(40).optional(),
  quantity: nonNegativeInteger.optional(),
  alertThreshold: nonNegativeInteger.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Au moins un champ doit être fourni.");

export const pharmacyItemIdSchema = z.object({ id: z.string().trim().min(1).max(128) });

export const listPharmacyItemsSchema = z.object({
  search: z.string().trim().max(160).optional(),
  category: z.enum(PHARMACY_ITEM_CATEGORIES).optional(),
  active: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
}).strict();

export const listPharmacyAlertsSchema = z.object({
  category: z.enum(PHARMACY_ITEM_CATEGORIES).optional(),
  stockStatus: z.enum(PHARMACY_STOCK_LEVELS).optional(),
}).strict();
