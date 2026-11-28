export const OR_INTERVENTION_STATUSES = ["PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
export type OrInterventionStatus = (typeof OR_INTERVENTION_STATUSES)[number];

export const ACTIVE_OR_INTERVENTION_STATUSES = ["PLANNED", "IN_PROGRESS"] as const;

export interface OrIntervention {
  id: string;
  patientId: string;
  roomName: string;
  surgeon: string;
  scheduledAt: Date;
  durationMinutes: number;
  status: OrInterventionStatus;
  internalNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function isActiveOrInterventionStatus(status: OrInterventionStatus): boolean {
  return status === "PLANNED" || status === "IN_PROGRESS";
}
