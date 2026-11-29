import type { ReservationSlot } from "../../domain/entities/reservation.entity";
import type { ReservationRepository } from "../../domain/repositories/reservation.repository";
import {
  buildDaySlotStarts,
  reservationIntervalsOverlap,
} from "../../domain/value-objects/reservation-schedule.vo";
import type { ReservationSlotQuery } from "../../domain/repositories/reservation.repository";

export class ListReservationSlotsUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(query: ReservationSlotQuery): Promise<ReservationSlot[]> {
    const occupied = await this.reservations.listOccupied(query);
    const starts = buildDaySlotStarts(query.date);
    const now = this.now();

    return starts.map((start) => {
      const end = new Date(start.getTime() + query.durationMinutes * 60_000);
      const overlaps = occupied.some((item) =>
        reservationIntervalsOverlap(
          start,
          query.durationMinutes,
          item.scheduledAt,
          item.durationMinutes,
        ),
      );
      return {
        start,
        end,
        available: start > now && !overlaps,
      };
    });
  }
}
