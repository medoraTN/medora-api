import { z } from "zod";

const examType = z.enum(["BIOLOGY", "RADIOLOGY", "ULTRASOUND", "CT", "MRI", "OTHER"]);
const examPriority = z.enum(["ROUTINE", "URGENT", "STAT"]);
const examStatus = z.enum([
  "REQUESTED",
  "SCHEDULED",
  "IN_PROGRESS",
  "RESULT_AVAILABLE",
  "CANCELLED",
]);

const optionalDateTime = z.iso.datetime({ offset: true }).nullable().optional();

export const createExamRequestSchema = z.object({
  patientId: z.string().trim().min(1).max(128),
  type: examType,
  description: z.string().trim().min(1).max(2000),
  priority: examPriority.optional(),
  requestedAt: z.iso.datetime({ offset: true }).optional(),
  scheduledAt: optionalDateTime,
}).strict();

export const listExamRequestsQuerySchema = z.object({
  date: z.iso.date().optional(),
  status: examStatus.optional(),
  patientId: z.string().trim().min(1).max(128).optional(),
  type: examType.optional(),
  priority: examPriority.optional(),
  bucket: z.enum(["today", "pending", "available"]).optional(),
}).strict();

export const examRequestIdParamsSchema = z.object({
  id: z.string().trim().min(1, "L’identifiant de la demande d’examen est requis.").max(128),
});

export const patientIdParamsSchema = z.object({
  patientId: z.string().trim().min(1, "L’identifiant du patient est requis.").max(128),
});

export const updateExamRequestSchema = z.object({
  type: examType.optional(),
  description: z.string().trim().min(1).max(2000).optional(),
  priority: examPriority.optional(),
  status: examStatus.optional(),
  scheduledAt: optionalDateTime,
  resultNote: z.string().trim().max(5000).nullable().optional(),
  resultLink: z.string().trim().url().max(2000).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Au moins un champ doit être fourni.");

export const markExamResultSchema = z.object({
  resultNote: z.string().trim().max(5000).nullable().optional(),
  resultLink: z.string().trim().url().max(2000).nullable().optional(),
}).strict();

export const addExamResultCommentSchema = z.object({
  content: z.string().trim().min(1, "Le commentaire ne peut pas être vide.").max(5000),
}).strict();

export type CreateExamRequestBody = z.infer<typeof createExamRequestSchema>;
export type UpdateExamRequestBody = z.infer<typeof updateExamRequestSchema>;
export type MarkExamResultBody = z.infer<typeof markExamResultSchema>;

