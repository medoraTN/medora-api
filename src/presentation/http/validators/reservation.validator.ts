import { z } from "zod";

const serviceTypes = ["CONSULTATION", "EXAM", "LAB", "IMAGING", "OR"] as const;
const statuses = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "POSTPONED",
] as const;

const futureDateTime = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine((value) => value > new Date(), "La date de réservation doit être dans le futur.");

export const createReservationSchema = z
  .object({
    patientId: z.string().trim().min(1).max(128),
    serviceType: z.enum(serviceTypes),
    service: z.string().trim().min(1).max(200).optional(),
    practitioner: z.string().trim().max(200).nullable().optional(),
    examination: z.string().trim().max(200).nullable().optional(),
    roomId: z.string().trim().min(1).max(128).nullable().optional(),
    scheduledAt: futureDateTime,
    durationMinutes: z.number().int().min(1).max(1440),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.serviceType === "OR" && !value.roomId) {
      ctx.addIssue({
        code: "custom",
        path: ["roomId"],
        message: "Une salle de bloc est requise pour une réservation OR.",
      });
    }
  });

export const listReservationsQuerySchema = z
  .object({
    date: z.iso.date().optional(),
    dateFrom: z.iso.date().optional(),
    dateTo: z.iso.date().optional(),
    status: z.enum(statuses).optional(),
    serviceType: z.enum(serviceTypes).optional(),
    patientId: z.string().trim().min(1).max(128).optional(),
    roomId: z.string().trim().min(1).max(128).optional(),
  })
  .strict();

const reminderStatuses = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "POSTPONED",
] as const;

export const listReservationRemindersQuerySchema = z
  .object({
    date: z.iso.date().optional(),
    status: z.enum(reminderStatuses).optional(),
    serviceType: z.enum(serviceTypes).optional(),
  })
  .strict();

export const listReservationSlotsQuerySchema = z
  .object({
    date: z.iso.date(),
    serviceType: z.enum(serviceTypes),
    durationMinutes: z.coerce.number().int().min(1).max(1440).default(30),
    roomId: z.string().trim().min(1).max(128).optional(),
    excludeReservationId: z.string().trim().min(1).max(128).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.serviceType === "OR" && !value.roomId) {
      ctx.addIssue({
        code: "custom",
        path: ["roomId"],
        message: "Une salle de bloc est requise pour une réservation OR.",
      });
    }
  });

export const reservationIdParamsSchema = z.object({
  id: z.string().trim().min(1, "L’identifiant de la réservation est requis.").max(128),
});

export const updateReservationSchema = z
  .object({
    serviceType: z.enum(serviceTypes).optional(),
    service: z.string().trim().min(1).max(200).optional(),
    practitioner: z.string().trim().max(200).nullable().optional(),
    examination: z.string().trim().max(200).nullable().optional(),
    roomId: z.string().trim().min(1).max(128).nullable().optional(),
    scheduledAt: futureDateTime.optional(),
    durationMinutes: z.number().int().min(1).max(1440).optional(),
    status: z.enum(statuses).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Au moins un champ doit être fourni.");

export const rescheduleReservationSchema = z
  .object({
    scheduledAt: futureDateTime,
    durationMinutes: z.number().int().min(1).max(1440).optional(),
    roomId: z.string().trim().min(1).max(128).nullable().optional(),
  })
  .strict();

export const cancelReservationSchema = z
  .object({
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict()
  .optional()
  .default({});

export type CreateReservationBody = z.infer<typeof createReservationSchema>;
export type UpdateReservationBody = z.infer<typeof updateReservationSchema>;
