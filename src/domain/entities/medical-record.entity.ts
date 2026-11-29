export interface ClinicalNoteAuthor {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ClinicalNote {
  id: string;
  medicalRecordId: string;
  content: string;
  authorId: string;
  author: ClinicalNoteAuthor;
  createdAt: Date;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  admissionReason: string | null;
  allergies: string | null;
  essentialHistory: string | null;
  diagnosis: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MedicalRecordWithNotes extends MedicalRecord {
  notes: ClinicalNote[];
}
