import type { Patient, PatientStatus } from "../../domain/entities/patient.entity";
import { InvalidPatientStatusTransitionError } from "../../domain/errors/invalid-patient-status-transition-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import { canTransitionPatientStatus } from "../../domain/value-objects/patient-status.vo";
import type { PatientCareSyncService } from "../services/patient-care-sync.service";

export class UpdatePatientStatusUseCase {
  constructor(
    private readonly patients: PatientRepository,
    private readonly careSync?: PatientCareSyncService,
  ) {}

  async execute(id: string, status: PatientStatus, changedById: string): Promise<Patient> {
    const patient = await this.patients.findById(id);
    if (!patient) throw new NotFoundError("Patient");
    if (!canTransitionPatientStatus(patient.status, status)) {
      throw new InvalidPatientStatusTransitionError(patient.status, status);
    }

    if (status === "READY_FOR_DISCHARGE" && this.careSync) {
      await this.careSync.assertCanBecomeReadyForDischarge(id);
    }

    const updated = await this.patients.updateStatus(id, patient.status, status, changedById);

    if (this.careSync) {
      await this.careSync.finalizeCareIfTerminal(id, status, changedById);
    }

    return updated;
  }
}
