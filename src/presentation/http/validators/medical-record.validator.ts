import { z } from "zod";

const nullableText = z.string().trim().max(5000).nullable().optional();

export const patientIdParamsSchema = z.object({
  patientId: z.string().trim().min(1, "L’identifiant du patient est requis.").max(128),
});

export const updateMedicalRecordSchema = z.object({
  admissionReason: nullableText,
  allergies: nullableText,
  essentialHistory: nullableText,
  diagnosis: nullableText,
}).strict().refine((value) => Object.keys(value).length > 0, "Au moins un champ doit être fourni.");

export const addClinicalNoteSchema = z.object({
  content: z.string().trim().min(1, "La note clinique ne peut pas être vide.").max(5000),
}).strict();
