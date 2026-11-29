import type {
  ReservationServiceType,
  ReservationStatus,
} from "../../domain/entities/reservation.entity";
import type { ReservationRepository } from "../../domain/repositories/reservation.repository";

export interface ReservationReminderQuery {
  date?: string;
  serviceType?: ReservationServiceType;
  status?: Exclude<ReservationStatus, "CANCELLED">;
}

function utcDateString(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function addUtcDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return utcDateString(value);
}

/** Upcoming reservations for today and the next 7 days (UTC), excluding cancelled. */
export class ListReservationRemindersUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(query: ReservationReminderQuery = {}) {
    const today = utcDateString(this.now());
    const dateTo = addUtcDays(today, 7);

    const items = await this.reservations.list({
      ...(query.date
        ? { date: query.date }
        : { dateFrom: today, dateTo }),
      ...(query.serviceType ? { serviceType: query.serviceType } : {}),
      ...(query.status ? { status: query.status } : {}),
    });

    return items.filter((reservation) => reservation.status !== "CANCELLED");
  }
}
