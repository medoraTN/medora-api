import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type {
  InterventionUpdate,
  InterventionRepository,
} from "../../domain/repositories/intervention.repository";

export class UpdateInterventionUseCase {
  constructor(
    private readonly interventions: InterventionRepository,
    private readonly patients: PatientRepository,
  ) {}
  async execute(id: string, input: InterventionUpdate, actorUserId: string) {
    if (input.scheduledAt && input.scheduledAt.getTime() <= Date.now()) {
      throw new ConflictError(
        "La date de l’intervention doit être dans le futur.",
        "INVALID_SCHEDULE",
      );
    }
    if (input.patientId && !(await this.patients.findById(input.patientId)))
      throw new NotFoundError("Patient");
    return this.interventions.update(id, input, actorUserId);
  }
}
