import type {
  InterventionHistoryAction,
  InterventionStatus,
  SurgicalIntervention,
  SurgicalInterventionHistory,
} from "../entities/intervention.entity";

export interface InterventionInput {
  patientId: string;
  operatingRoomId: string;
  surgeon: string;
  scheduledAt: Date;
  durationMinutes: number;
}
export interface InterventionUpdate extends Partial<InterventionInput> {
  status?: InterventionStatus;
}
export interface InterventionQuery {
  date?: string;
  operatingRoomId?: string;
  status?: InterventionStatus;
}
export interface InterventionRepository {
  create(
    input: InterventionInput,
    actorUserId: string,
  ): Promise<SurgicalIntervention>;
  list(query: InterventionQuery): Promise<SurgicalIntervention[]>;
  update(
    id: string,
    input: InterventionUpdate,
    actorUserId: string,
  ): Promise<SurgicalIntervention>;
  cancel(id: string, actorUserId: string): Promise<SurgicalIntervention>;
  history(id: string): Promise<SurgicalInterventionHistory[]>;
}
