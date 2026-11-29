import type { MedicalRecordRepository } from "../../domain/repositories/medical-record.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type { UpdateMedicalRecordDto } from "../dto/update-medical-record.dto";
import { GetMedicalRecordUseCase } from "./get-medical-record.use-case";

function normalizeNullable(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export class UpdateMedicalRecordUseCase {
  constructor(
    private readonly records: MedicalRecordRepository,
    private readonly patients: PatientRepository,
  ) {}

  async execute(patientId: string, input: UpdateMedicalRecordDto) {
    const getter = new GetMedicalRecordUseCase(this.records, this.patients);
    const record = await getter.execute(patientId);

    const updated = await this.records.update(record.id, {
      ...(input.admissionReason !== undefined
        ? { admissionReason: normalizeNullable(input.admissionReason) ?? null }
        : {}),
      ...(input.allergies !== undefined
        ? { allergies: normalizeNullable(input.allergies) ?? null }
        : {}),
      ...(input.essentialHistory !== undefined
        ? { essentialHistory: normalizeNullable(input.essentialHistory) ?? null }
        : {}),
      ...(input.diagnosis !== undefined
        ? { diagnosis: normalizeNullable(input.diagnosis) ?? null }
        : {}),
    });

    const notes = await this.records.listNotes(updated.id);
    return { ...updated, notes };
  }
}
