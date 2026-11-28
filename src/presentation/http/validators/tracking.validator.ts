import { z } from "zod";
import { TRACKING_SERVICES } from "../../../domain/entities/tracking-item.entity";

export const listTrackingQuerySchema = z
  .object({
    service: z.enum(TRACKING_SERVICES).optional(),
    status: z.string().trim().min(1).max(50).optional(),
    date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  })
  .strict();
