import type { InterventionRepository } from "../../domain/repositories/intervention.repository";

export class ListInterventionHistoryUseCase {
  constructor(private readonly interventions: InterventionRepository) {}
  execute(id: string) {
    return this.interventions.history(id);
  }
}
