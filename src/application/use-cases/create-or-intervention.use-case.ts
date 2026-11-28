import { ValidationError } from "../../domain/errors/domain-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { OrInterventionRepository } from "../../domain/repositories/or-intervention.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type { CreateOrInterventionDto } from "../dto/create-or-intervention.dto";

export class CreateOrInterventionUseCase {
  constructor(
    private readonly interventions: OrInterventionRepository,
    private readonly patients: PatientRepository,
  ) {}

  async execute(input: CreateOrInterventionDto) {
    if (!(await this.patients.findById(input.patientId))) throw new NotFoundError("Patient");
    const scheduledAt = new Date(input.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new ValidationError("La date/heure d’intervention est invalide.", [
        { field: "scheduledAt", message: "Date/heure invalide." },
      ]);
    }
    return this.interventions.create({
      patientId: input.patientId,
      roomName: input.roomName.trim(),
      surgeon: input.surgeon.trim(),
      scheduledAt,
      durationMinutes: input.durationMinutes,
      status: "PLANNED",
      internalNotes: input.internalNotes?.trim() ? input.internalNotes.trim() : null,
    });
  }
}
