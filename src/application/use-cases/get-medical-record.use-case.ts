import { NotFoundError } from "../../domain/errors/not-found-error";
import type { MedicalRecordRepository } from "../../domain/repositories/medical-record.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";

export class GetMedicalRecordUseCase {
  constructor(
    private readonly records: MedicalRecordRepository,
    private readonly patients: PatientRepository,
  ) {}

  async execute(patientId: string) {
    const patient = await this.patients.findById(patientId);
    if (!patient) throw new NotFoundError("Patient");

    const existing = await this.records.findByPatientIdWithNotes(patientId);
    if (existing) return existing;

    const created = await this.records.create({
      patientId,
      admissionReason: patient.arrivalReason || null,
      allergies: null,
      essentialHistory: null,
      diagnosis: null,
    });
    return { ...created, notes: [] };
  }
}
