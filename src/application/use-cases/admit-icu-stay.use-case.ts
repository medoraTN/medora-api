import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import { canAssignToBedStatus } from "../../domain/value-objects/bed-status.vo";
import type { BedRepository } from "../../domain/repositories/bed.repository";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type { UnitRepository } from "../../domain/repositories/unit.repository";
import type { AdmitIcuStayDto } from "../dto/admit-icu-stay.dto";
import type { PatientCareSyncService } from "../services/patient-care-sync.service";

export class AdmitIcuStayUseCase {
  constructor(
    private readonly stays: IcuStayRepository,
    private readonly beds: BedRepository,
    private readonly units: UnitRepository,
    private readonly patients: PatientRepository,
    private readonly careSync?: PatientCareSyncService,
  ) {}

  async execute(input: AdmitIcuStayDto, actorUserId: string) {
    if (!(await this.patients.findById(input.patientId))) throw new NotFoundError("Patient");

    const bed = await this.beds.findById(input.bedId);
    if (!bed) throw new NotFoundError("Lit");

    const unit = await this.units.findById(bed.unitId);
    if (!unit) throw new NotFoundError("Unité");
    if (unit.kind !== "ICU") {
      throw new ConflictError("Le lit doit appartenir à une unité ICU.", "BED_NOT_ICU");
    }

    if (await this.stays.findActiveByPatientId(input.patientId)) {
      throw new ConflictError("Ce patient est déjà admis en ICU.", "PATIENT_ALREADY_IN_ICU");
    }
    if (await this.stays.findActiveByBedId(input.bedId)) {
      throw new ConflictError("Ce lit ICU a déjà un séjour actif.", "ICU_BED_OCCUPIED");
    }

    const occupiedElsewhere = await this.beds.findByPatientId(input.patientId);
    if (occupiedElsewhere && occupiedElsewhere.id !== input.bedId) {
      if (!canAssignToBedStatus(bed.status) || bed.currentPatientId) {
        throw new ConflictError("Ce lit n’est pas disponible pour une attribution.", "BED_NOT_AVAILABLE");
      }
      await this.beds.transferPatient(occupiedElsewhere.id, input.bedId, actorUserId);
    } else if (!bed.currentPatientId || bed.currentPatientId !== input.patientId) {
      if (!canAssignToBedStatus(bed.status) || bed.currentPatientId) {
        throw new ConflictError("Ce lit n’est pas disponible pour une attribution.", "BED_NOT_AVAILABLE");
      }
      await this.beds.assignPatient(input.bedId, input.patientId, actorUserId);
    }

    const stay = await this.stays.admit({
      patientId: input.patientId,
      bedId: input.bedId,
      condition: input.condition ?? "STABLE",
      internalNotes: input.internalNotes?.trim() ? input.internalNotes.trim() : null,
      actorUserId,
    });
    if (this.careSync) {
      await this.careSync.promoteWaitingPatient(input.patientId, actorUserId);
    }
    return stay;
  }
}
