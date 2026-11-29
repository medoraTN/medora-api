import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { IcuCondition } from "../../domain/entities/icu-stay.entity";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";

export class UpdateIcuConditionUseCase {
  constructor(private readonly stays: IcuStayRepository) {}

  async execute(stayId: string, condition: IcuCondition, actorUserId: string) {
    const stay = await this.stays.findById(stayId);
    if (!stay) throw new NotFoundError("Séjour ICU");
    if (stay.dischargedAt) {
      throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
    }
    if (stay.condition === condition) return stay;
    return this.stays.updateCondition(stayId, condition, actorUserId);
  }
}
