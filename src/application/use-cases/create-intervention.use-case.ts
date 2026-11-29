import { NotFoundError } from "../../domain/errors/not-found-error";
import { ValidationError } from "../../domain/errors/domain-error";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type {
  InterventionInput,
  InterventionRepository,
} from "../../domain/repositories/intervention.repository";

export class CreateInterventionUseCase {
  constructor(
    private readonly interventions: InterventionRepository,
    private readonly patients: PatientRepository,
  ) {}
  async execute(input: InterventionInput, actorUserId: string) {
    if (!(await this.patients.findById(input.patientId)))
      throw new NotFoundError("Patient");
    if (input.scheduledAt.getTime() <= Date.now()) {
      throw new ValidationError(
        "La date de l’intervention doit être dans le futur.",
        [
          {
            field: "scheduledAt",
            message: "La date de l’intervention doit être dans le futur.",
          },
        ],
      );
    }
    return this.interventions.create(input, actorUserId);
  }
}
