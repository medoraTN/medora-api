import { z } from "zod";
import { PHARMACY_MOVEMENT_REASONS, PHARMACY_MOVEMENT_TYPES } from "../../../domain/entities/pharmacy-stock-movement.entity";

export const createPharmacyMovementSchema = z.object({
  itemId: z.string().trim().min(1).max(128),
  type: z.enum(PHARMACY_MOVEMENT_TYPES),
  quantity: z.number().int().positive(),
  reason: z.enum(PHARMACY_MOVEMENT_REASONS).optional(),
  occurredAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  comment: z.string().trim().max(1000).optional(),
}).strict().superRefine((value, ctx) => {
  if (value.type === "OUT" && !value.reason) ctx.addIssue({ code: "custom", path: ["reason"], message: "Le motif est requis pour une sortie." });
  if (value.type === "IN" && value.reason) ctx.addIssue({ code: "custom", path: ["reason"], message: "Le motif ne s'applique qu'aux sorties." });
});

export const listPharmacyMovementsSchema = z.object({
  itemId: z.string().trim().min(1).max(128).optional(),
  type: z.enum(PHARMACY_MOVEMENT_TYPES).optional(),
  dateFrom: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
  dateTo: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
}).strict().refine((query) => !query.dateFrom || !query.dateTo || query.dateFrom <= query.dateTo, { path: ["dateTo"], message: "La date de fin doit être postérieure ou égale à la date de début." });

export const pharmacyMovementItemParamsSchema = z.object({ id: z.string().trim().min(1).max(128) });
