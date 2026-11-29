import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { BedRepository } from "../../domain/repositories/bed.repository";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";

export class DischargeIcuStayUseCase {
  constructor(
    private readonly stays: IcuStayRepository,
    private readonly beds: BedRepository,
  ) {}

  async execute(stayId: string, actorUserId: string) {
    const stay = await this.stays.findById(stayId);
    if (!stay) throw new NotFoundError("Séjour ICU");
    if (stay.dischargedAt) {
      throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
    }

    const bed = await this.beds.findById(stay.bedId);
    if (bed?.currentPatientId === stay.patientId && bed.status === "OCCUPIED") {
      await this.beds.releasePatient(stay.bedId, actorUserId);
    }

    return this.stays.discharge(stayId, actorUserId);
  }
}
