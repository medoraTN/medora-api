import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";

export class UpdateIcuNotesUseCase {
  constructor(private readonly stays: IcuStayRepository) {}

  async execute(stayId: string, internalNotes: string | null, actorUserId: string) {
    const stay = await this.stays.findById(stayId);
    if (!stay) throw new NotFoundError("Séjour ICU");
    if (stay.dischargedAt) {
      throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
    }
    const notes = internalNotes?.trim() ? internalNotes.trim() : null;
    if (stay.internalNotes === notes) return stay;
    return this.stays.updateNotes(stayId, notes, actorUserId);
  }
}
