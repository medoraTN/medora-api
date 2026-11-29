import { randomUUID } from "node:crypto";
import type {
  Reservation,
  ReservationHistory,
  ReservationHistoryAction,
  ReservationStatus,
} from "../../src/domain/entities/reservation.entity";
import { ACTIVE_RESERVATION_STATUSES } from "../../src/domain/entities/reservation.entity";
import { ConflictError } from "../../src/domain/errors/conflict-error";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import type {
  CreateReservationRecord,
  ReservationListQuery,
  ReservationRepository,
  ReservationSlotQuery,
  UpdateReservationRecord,
} from "../../src/domain/repositories/reservation.repository";
import { reservationIntervalsOverlap } from "../../src/domain/value-objects/reservation-schedule.vo";

export class InMemoryReservationRepository implements ReservationRepository {
  private readonly records = new Map<string, Reservation>();
  private readonly events: ReservationHistory[] = [];

  clear(): void {
    this.records.clear();
    this.events.length = 0;
  }

  async create(
    input: CreateReservationRecord,
    actorUserId: string,
  ): Promise<Reservation> {
    this.assertNoOverlap(input, null);
    const now = new Date();
    const reservation: Reservation = {
      ...input,
      cancelReason: input.cancelReason ?? null,
      previousScheduledAt: input.previousScheduledAt ?? null,
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(reservation.id, reservation);
    this.addHistory(reservation, "CREATED", actorUserId);
    return reservation;
  }

  async findById(id: string): Promise<Reservation | null> {
    return this.records.get(id) ?? null;
  }

  async listByPatient(patientId: string): Promise<Reservation[]> {
    return [...this.records.values()]
      .filter((reservation) => reservation.patientId === patientId)
      .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  }

  async list(query: ReservationListQuery): Promise<Reservation[]> {
    const dayStart = query.date
      ? new Date(`${query.date}T00:00:00.000Z`).getTime()
      : undefined;
    const dayEnd =
      dayStart === undefined ? undefined : dayStart + 24 * 60 * 60 * 1000;
    const rangeStart = query.dateFrom
      ? new Date(`${query.dateFrom}T00:00:00.000Z`).getTime()
      : undefined;
    const rangeEnd = query.dateTo
      ? new Date(`${query.dateTo}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000
      : undefined;

    return [...this.records.values()]
      .filter((r) => !query.patientId || r.patientId === query.patientId)
      .filter((r) => !query.status || r.status === query.status)
      .filter((r) => !query.serviceType || r.serviceType === query.serviceType)
      .filter((r) => !query.roomId || r.roomId === query.roomId)
      .filter((r) => {
        const t = r.scheduledAt.getTime();
        if (dayStart !== undefined && dayEnd !== undefined) {
          return t >= dayStart && t < dayEnd;
        }
        if (rangeStart !== undefined && t < rangeStart) return false;
        if (rangeEnd !== undefined && t >= rangeEnd) return false;
        return true;
      })
      .sort(
        (a, b) =>
          a.scheduledAt.getTime() - b.scheduledAt.getTime() ||
          a.id.localeCompare(b.id),
      );
  }

  async listOccupied(query: ReservationSlotQuery): Promise<Reservation[]> {
    const dayStart = new Date(`${query.date}T00:00:00.000Z`).getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    return [...this.records.values()]
      .filter((r) => ACTIVE_RESERVATION_STATUSES.includes(r.status))
      .filter((r) => r.id !== query.excludeReservationId)
      .filter((r) => {
        const t = r.scheduledAt.getTime();
        return t >= dayStart && t < dayEnd;
      })
      .filter(
        (r) =>
          r.serviceType === query.serviceType ||
          (query.roomId != null && r.roomId === query.roomId),
      )
      .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  }

  async update(
    id: string,
    data: UpdateReservationRecord,
    actorUserId: string,
    action: ReservationHistoryAction = "UPDATED",
  ): Promise<Reservation> {
    const current = this.records.get(id);
    if (!current) throw new NotFoundError("Réservation");
    const updated: Reservation = {
      ...current,
      ...data,
      updatedAt: new Date(),
    };
    this.assertNoOverlap(updated, id);
    this.records.set(id, updated);
    this.addHistory(updated, action, actorUserId);
    return updated;
  }

  updateStatus(
    id: string,
    status: ReservationStatus,
    actorUserId: string,
    cancelReason?: string | null,
  ): Promise<Reservation> {
    return this.update(
      id,
      {
        status,
        ...(cancelReason !== undefined ? { cancelReason } : {}),
      },
      actorUserId,
      status === "CANCELLED" ? "CANCELLED" : "STATUS_CHANGED",
    );
  }

  async history(id: string): Promise<ReservationHistory[]> {
    if (!this.records.has(id)) throw new NotFoundError("Réservation");
    return this.events
      .filter((event) => event.reservationId === id)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  private assertNoOverlap(
    candidate: Pick<
      Reservation,
      "serviceType" | "roomId" | "scheduledAt" | "durationMinutes" | "status"
    >,
    excludeId: string | null,
  ): void {
    if (!ACTIVE_RESERVATION_STATUSES.includes(candidate.status)) return;
    for (const other of this.records.values()) {
      if (excludeId && other.id === excludeId) continue;
      if (!ACTIVE_RESERVATION_STATUSES.includes(other.status)) continue;
      const sameService = other.serviceType === candidate.serviceType;
      const sameRoom =
        candidate.roomId != null && other.roomId === candidate.roomId;
      if (!sameService && !sameRoom) continue;
      if (
        reservationIntervalsOverlap(
          candidate.scheduledAt,
          candidate.durationMinutes,
          other.scheduledAt,
          other.durationMinutes,
        )
      ) {
        throw new ConflictError(
          sameRoom
            ? "Cette salle est déjà réservée sur ce créneau."
            : "Ce créneau est déjà réservé pour ce service.",
          "RESERVATION_SCHEDULE_CONFLICT",
        );
      }
    }
  }

  private addHistory(
    reservation: Reservation,
    action: ReservationHistoryAction,
    actorUserId: string,
  ): void {
    this.events.push({
      id: randomUUID(),
      reservationId: reservation.id,
      action,
      snapshot: { ...reservation },
      actorUserId,
      createdAt: new Date(),
    });
  }
}
