import type {
  InterventionQuery,
  InterventionRepository,
} from "../../domain/repositories/intervention.repository";

export class ListInterventionsUseCase {
  constructor(private readonly interventions: InterventionRepository) {}
  execute(query: InterventionQuery) {
    return this.interventions.list(query);
  }
}
