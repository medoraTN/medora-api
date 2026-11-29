import type { IcuStayListQuery, IcuStayRepository } from "../../domain/repositories/icu-stay.repository";

export class ListIcuStaysUseCase {
  constructor(private readonly stays: IcuStayRepository) {}

  execute(query: IcuStayListQuery = {}) {
    return this.stays.list(query);
  }
}
