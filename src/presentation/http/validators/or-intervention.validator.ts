import { z } from "zod";
import { OR_INTERVENTION_STATUSES } from "../../../domain/entities/or-intervention.entity";

export const createOrInterventionSchema = z
  .object({
    patientId: z.string().trim().min(1).max(128),
    roomName: z.string().trim().min(1, "La salle est requise.").max(100),
    surgeon: z.string().trim().min(1, "Le chirurgien est requis.").max(100),
    scheduledAt: z.string().trim().min(1),
    durationMinutes: z.number().int().positive().max(24 * 60),
    internalNotes: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const listOrInterventionsQuerySchema = z
  .object({
    date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    status: z.enum(OR_INTERVENTION_STATUSES).optional(),
    activeOnly: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => (value === undefined ? undefined : value === "true")),
  })
  .strict();
