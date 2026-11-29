export const INTERVENTION_STATUSES = [
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number];
export type InterventionHistoryAction =
  "CREATED" | "UPDATED" | "STATUS_CHANGED" | "CANCELLED";

export interface SurgicalIntervention {
  id: string;
  patientId: string;
  operatingRoomId: string;
  surgeon: string;
  scheduledAt: Date;
  durationMinutes: number;
  status: InterventionStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface SurgicalInterventionHistory {
  id: string;
  interventionId: string;
  action: InterventionHistoryAction;
  snapshot: unknown;
  actorUserId: string;
  createdAt: Date;
}
