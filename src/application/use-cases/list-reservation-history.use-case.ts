import type { ReservationRepository } from "../../domain/repositories/reservation.repository";

export class ListReservationHistoryUseCase {
  constructor(private readonly reservations: ReservationRepository) {}

  execute(id: string) {
    return this.reservations.history(id);
  }
}
