export interface UpdateMedicalRecordDto {
  admissionReason?: string | null | undefined;
  allergies?: string | null | undefined;
  essentialHistory?: string | null | undefined;
  diagnosis?: string | null | undefined;
}

export interface AddClinicalNoteDto {
  content: string;
}
