import { z } from "zod";
import { INTERVENTION_STATUSES } from "../../../domain/entities/intervention.entity";

const futureDateTime = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine(
    (value) => value > new Date(),
    "La date de l’intervention doit être dans le futur.",
  );

export const createInterventionSchema = z
  .object({
    patientId: z.string().trim().min(1).max(128),
    operatingRoomId: z.string().trim().min(1).max(128),
    surgeon: z.string().trim().min(1).max(200),
    scheduledAt: futureDateTime,
    durationMinutes: z.number().int().min(1).max(1440),
  })
  .strict();

export const listInterventionsQuerySchema = z
  .object({
    date: z.iso.date().optional(),
    operatingRoomId: z.string().trim().min(1).max(128).optional(),
    status: z.enum(INTERVENTION_STATUSES).optional(),
  })
  .strict();

export const interventionIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export const updateInterventionSchema = z
  .object({
    patientId: z.string().trim().min(1).max(128).optional(),
    operatingRoomId: z.string().trim().min(1).max(128).optional(),
    surgeon: z.string().trim().min(1).max(200).optional(),
    scheduledAt: futureDateTime.optional(),
    durationMinutes: z.number().int().min(1).max(1440).optional(),
    status: z.enum(INTERVENTION_STATUSES).optional(),
  })
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Au moins un champ doit être fourni.",
  );
