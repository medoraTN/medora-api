import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  Reservation,
  ReservationHistory,
  ReservationHistoryAction,
  ReservationStatus,
} from "../../../domain/entities/reservation.entity";
import { ACTIVE_RESERVATION_STATUSES } from "../../../domain/entities/reservation.entity";
import { ConflictError } from "../../../domain/errors/conflict-error";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import type {
  CreateReservationRecord,
  ReservationListQuery,
  ReservationRepository,
  ReservationSlotQuery,
  UpdateReservationRecord,
} from "../../../domain/repositories/reservation.repository";

export class PrismaReservationRepository implements ReservationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(reservation: CreateReservationRecord, actorUserId: string): Promise<Reservation> {
    return this.prisma.$transaction(async (tx) => {
      if (reservation.roomId) await this.lockRoom(tx, reservation.roomId);
      await this.assertNoOverlap(tx, reservation, null);
      try {
        const created = await tx.reservation.create({
          data: {
            patientId: reservation.patientId,
            serviceType: reservation.serviceType,
            service: reservation.service,
            practitioner: reservation.practitioner,
            examination: reservation.examination,
            roomId: reservation.roomId,
            scheduledAt: reservation.scheduledAt,
            durationMinutes: reservation.durationMinutes,
            status: reservation.status,
            cancelReason: reservation.cancelReason ?? null,
            previousScheduledAt: reservation.previousScheduledAt ?? null,
          },
        });
        await this.writeHistory(tx, created, "CREATED", actorUserId);
        return created;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
          throw new NotFoundError("Patient ou salle");
        }
        throw error;
      }
    });
  }

  findById(id: string): Promise<Reservation | null> {
    return this.prisma.reservation.findUnique({ where: { id } });
  }

  listByPatient(patientId: string): Promise<Reservation[]> {
    return this.prisma.reservation.findMany({
      where: { patientId },
      orderBy: { scheduledAt: "asc" },
    });
  }

  list(query: ReservationListQuery): Promise<Reservation[]> {
    const dayStart = query.date ? new Date(`${query.date}T00:00:00.000Z`) : undefined;
    const dayEnd = dayStart ? new Date(dayStart.getTime() + 86_400_000) : undefined;
    const rangeStart = query.dateFrom
      ? new Date(`${query.dateFrom}T00:00:00.000Z`)
      : undefined;
    const rangeEndExclusive = query.dateTo
      ? new Date(new Date(`${query.dateTo}T00:00:00.000Z`).getTime() + 86_400_000)
      : undefined;

    return this.prisma.reservation.findMany({
      where: {
        ...(query.patientId ? { patientId: query.patientId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.serviceType ? { serviceType: query.serviceType } : {}),
        ...(query.roomId ? { roomId: query.roomId } : {}),
        ...(dayStart && dayEnd
          ? { scheduledAt: { gte: dayStart, lt: dayEnd } }
          : rangeStart || rangeEndExclusive
            ? {
                scheduledAt: {
                  ...(rangeStart ? { gte: rangeStart } : {}),
                  ...(rangeEndExclusive ? { lt: rangeEndExclusive } : {}),
                },
              }
            : {}),
      },
      orderBy: [{ scheduledAt: "asc" }, { id: "asc" }],
    });
  }

  listOccupied(query: ReservationSlotQuery): Promise<Reservation[]> {
    const dayStart = new Date(`${query.date}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart.getTime() + 86_400_000);
    return this.prisma.reservation.findMany({
      where: {
        status: { in: [...ACTIVE_RESERVATION_STATUSES] },
        scheduledAt: { gte: dayStart, lt: dayEnd },
        ...(query.excludeReservationId
          ? { id: { not: query.excludeReservationId } }
          : {}),
        OR: [
          { serviceType: query.serviceType },
          ...(query.roomId ? [{ roomId: query.roomId }] : []),
        ],
      },
      orderBy: { scheduledAt: "asc" },
    });
  }

  update(
    id: string,
    data: UpdateReservationRecord,
    actorUserId: string,
    action: ReservationHistoryAction = "UPDATED",
  ): Promise<Reservation> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT "id" FROM "reservations" WHERE "id" = ${id} FOR UPDATE
      `);
      if (!locked.length) throw new NotFoundError("Réservation");
      const current = await tx.reservation.findUnique({ where: { id } });
      if (!current) throw new NotFoundError("Réservation");

      const next = { ...current, ...data };
      if (next.roomId) await this.lockRoom(tx, next.roomId);
      if (ACTIVE_RESERVATION_STATUSES.includes(next.status)) {
        await this.assertNoOverlap(tx, next, id);
      }

      try {
        const updated = await tx.reservation.update({ where: { id }, data });
        await this.writeHistory(tx, updated, action, actorUserId);
        return updated;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
          throw new NotFoundError("Réservation");
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
          throw new NotFoundError("Salle de bloc");
        }
        throw error;
      }
    });
  }

  updateStatus(
    id: string,
    status: ReservationStatus,
    actorUserId: string,
    cancelReason?: string | null,
  ): Promise<Reservation> {
    const action: ReservationHistoryAction =
      status === "CANCELLED" ? "CANCELLED" : "STATUS_CHANGED";
    return this.update(
      id,
      {
        status,
        ...(cancelReason !== undefined ? { cancelReason } : {}),
      },
      actorUserId,
      action,
    );
  }

  async history(id: string): Promise<ReservationHistory[]> {
    const exists = await this.prisma.reservation.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new NotFoundError("Réservation");
    return this.prisma.reservationHistory.findMany({
      where: { reservationId: id },
      orderBy: { createdAt: "desc" },
    });
  }

  private async lockRoom(tx: Prisma.TransactionClient, roomId: string): Promise<void> {
    await tx.$queryRaw(
      Prisma.sql`SELECT "id" FROM "operating_rooms" WHERE "id" = ${roomId} FOR UPDATE`,
    );
  }

  private async assertNoOverlap(
    tx: Prisma.TransactionClient,
    candidate: Pick<
      Reservation,
      "serviceType" | "roomId" | "scheduledAt" | "durationMinutes" | "status"
    >,
    excludeId: string | null,
  ): Promise<void> {
    if (!ACTIVE_RESERVATION_STATUSES.includes(candidate.status)) return;
    const end = new Date(
      candidate.scheduledAt.getTime() + candidate.durationMinutes * 60_000,
    );
    const active = Prisma.join(
      ACTIVE_RESERVATION_STATUSES.map(
        (status) => Prisma.sql`${status}::"ReservationStatus"`,
      ),
    );

    const serviceConflicts = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT "id" FROM "reservations"
      WHERE "service_type" = ${candidate.serviceType}::"ReservationServiceType"
        AND "status" IN (${active})
        AND "scheduled_at" < ${end}
        AND "scheduled_at" + ("duration_minutes" * INTERVAL '1 minute') > ${candidate.scheduledAt}
        AND (${excludeId}::text IS NULL OR "id" <> ${excludeId})
      LIMIT 1
    `);
    if (serviceConflicts.length) {
      throw new ConflictError(
        "Ce créneau est déjà réservé pour ce service.",
        "RESERVATION_SCHEDULE_CONFLICT",
      );
    }

    if (!candidate.roomId) return;
    const roomConflicts = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT "id" FROM "reservations"
      WHERE "room_id" = ${candidate.roomId}
        AND "status" IN (${active})
        AND "scheduled_at" < ${end}
        AND "scheduled_at" + ("duration_minutes" * INTERVAL '1 minute') > ${candidate.scheduledAt}
        AND (${excludeId}::text IS NULL OR "id" <> ${excludeId})
      LIMIT 1
    `);
    if (roomConflicts.length) {
      throw new ConflictError(
        "Cette salle est déjà réservée sur ce créneau.",
        "RESERVATION_SCHEDULE_CONFLICT",
      );
    }
  }

  private async writeHistory(
    tx: Prisma.TransactionClient,
    reservation: Reservation,
    action: ReservationHistoryAction,
    actorUserId: string,
  ): Promise<void> {
    await tx.reservationHistory.create({
      data: {
        reservationId: reservation.id,
        action,
        snapshot: JSON.parse(JSON.stringify(reservation)) as Prisma.InputJsonValue,
        actorUserId,
      },
    });
  }
}
