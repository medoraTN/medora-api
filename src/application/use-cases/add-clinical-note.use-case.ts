import { ValidationError } from "../../domain/errors/domain-error";
import type { MedicalRecordRepository } from "../../domain/repositories/medical-record.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type { AddClinicalNoteDto } from "../dto/update-medical-record.dto";
import { GetMedicalRecordUseCase } from "./get-medical-record.use-case";

export class AddClinicalNoteUseCase {
  constructor(
    private readonly records: MedicalRecordRepository,
    private readonly patients: PatientRepository,
  ) {}

  async execute(patientId: string, input: AddClinicalNoteDto, authorUserId: string) {
    const content = input.content.trim();
    if (!content) {
      throw new ValidationError("Le contenu de la note est requis.", [
        { field: "content", message: "La note clinique ne peut pas être vide." },
      ]);
    }

    const getter = new GetMedicalRecordUseCase(this.records, this.patients);
    const record = await getter.execute(patientId);
    return this.records.addNote({
      medicalRecordId: record.id,
      content,
      authorId: authorUserId,
    });
  }
}
