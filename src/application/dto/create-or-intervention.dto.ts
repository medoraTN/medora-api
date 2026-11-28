export interface CreateOrInterventionDto {
  patientId: string;
  roomName: string;
  surgeon: string;
  scheduledAt: string;
  durationMinutes: number;
  internalNotes?: string | null;
}
