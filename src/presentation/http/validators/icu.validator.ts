import { z } from "zod";
import { ICU_CONDITIONS } from "../../../domain/entities/icu-stay.entity";

export const admitIcuStaySchema = z
  .object({
    patientId: z.string().trim().min(1).max(128),
    bedId: z.string().trim().min(1).max(128),
    condition: z.enum(ICU_CONDITIONS).optional(),
    internalNotes: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const listIcuStaysQuerySchema = z
  .object({
    activeOnly: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => (value === undefined ? undefined : value === "true")),
  })
  .strict();

export const icuStayIdParamsSchema = z.object({ id: z.string().trim().min(1).max(128) });

export const updateIcuConditionSchema = z
  .object({
    condition: z.enum(ICU_CONDITIONS),
  })
  .strict();

export const updateIcuNotesSchema = z
  .object({
    internalNotes: z.string().trim().max(2000).nullable(),
  })
  .strict();
