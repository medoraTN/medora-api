import type { InterventionRepository } from "../../domain/repositories/intervention.repository";

export class CancelInterventionUseCase {
  constructor(private readonly interventions: InterventionRepository) {}
  execute(id: string, actorUserId: string) {
    return this.interventions.cancel(id, actorUserId);
  }
}
