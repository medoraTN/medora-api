import { NotFoundError } from "../../domain/errors/not-found-error";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";

export class ListIcuStayHistoryUseCase {
  constructor(private readonly stays: IcuStayRepository) {}

  async execute(stayId: string) {
    if (!(await this.stays.findById(stayId))) throw new NotFoundError("Séjour ICU");
    return this.stays.listHistory(stayId);
  }
}
