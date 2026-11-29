import type {
  ClinicalNote,
  MedicalRecord,
  MedicalRecordWithNotes,
} from "../entities/medical-record.entity";

export type CreateMedicalRecordRecord = Omit<MedicalRecord, "id" | "createdAt" | "updatedAt">;

export type UpdateMedicalRecordRecord = Partial<
  Pick<MedicalRecord, "admissionReason" | "allergies" | "essentialHistory" | "diagnosis">
>;

export type CreateClinicalNoteRecord = {
  medicalRecordId: string;
  content: string;
  authorId: string;
};

export interface MedicalRecordRepository {
  findByPatientId(patientId: string): Promise<MedicalRecord | null>;
  findByPatientIdWithNotes(patientId: string): Promise<MedicalRecordWithNotes | null>;
  create(record: CreateMedicalRecordRecord): Promise<MedicalRecord>;
  update(id: string, data: UpdateMedicalRecordRecord): Promise<MedicalRecord>;
  addNote(note: CreateClinicalNoteRecord): Promise<ClinicalNote>;
  listNotes(medicalRecordId: string): Promise<ClinicalNote[]>;
}
