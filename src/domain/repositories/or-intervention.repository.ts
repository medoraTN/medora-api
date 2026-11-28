import type { OrIntervention, OrInterventionStatus } from "../entities/or-intervention.entity";

export type CreateOrInterventionRecord = Omit<OrIntervention, "id" | "createdAt" | "updatedAt" | "status"> & {
  status?: OrInterventionStatus;
};

export interface OrInterventionListQuery {
  date?: string;
  status?: OrInterventionStatus;
  activeOnly?: boolean;
}

export interface OrInterventionRepository {
  create(record: CreateOrInterventionRecord): Promise<OrIntervention>;
  findById(id: string): Promise<OrIntervention | null>;
  list(query?: OrInterventionListQuery): Promise<OrIntervention[]>;
  update(
    id: string,
    patch: Partial<Pick<OrIntervention, "roomName" | "surgeon" | "scheduledAt" | "durationMinutes" | "status" | "internalNotes">>,
  ): Promise<OrIntervention>;
}
