import type {
  OrInterventionListQuery,
  OrInterventionRepository,
} from "../../domain/repositories/or-intervention.repository";

export class ListOrInterventionsUseCase {
  constructor(private readonly interventions: OrInterventionRepository) {}

  execute(query: OrInterventionListQuery = {}) {
    return this.interventions.list(query);
  }
}
