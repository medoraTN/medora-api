import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  InterventionStatus,
  SurgicalIntervention,
} from "../../../domain/entities/intervention.entity";
import { ConflictError } from "../../../domain/errors/conflict-error";
import { InvalidInterventionTransitionError } from "../../../domain/errors/invalid-intervention-transition-error";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import { canTransitionInterventionStatus } from "../../../domain/value-objects/intervention-status.vo";
import type {
  InterventionInput,
  InterventionQuery,
  InterventionRepository,
  InterventionUpdate,
} from "../../../domain/repositories/intervention.repository";

const ACTIVE_STATUSES: InterventionStatus[] = ["PLANNED", "IN_PROGRESS"];

export class PrismaInterventionRepository implements InterventionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(
    input: InterventionInput,
    actorUserId: string,
  ): Promise<SurgicalIntervention> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockRooms(tx, [input.operatingRoomId]);
      const room = await tx.operatingRoom.findUnique({
        where: { id: input.operatingRoomId },
      });
      if (!room) throw new NotFoundError("Salle de bloc");
      await this.assertNoOverlap(tx, input, null);
      const intervention = await tx.surgicalIntervention.create({
        data: { ...input, status: "PLANNED" },
      });
      await this.writeHistory(tx, intervention, "CREATED", actorUserId);
      return intervention;
    });
  }

  list(query: InterventionQuery): Promise<SurgicalIntervention[]> {
    const dayStart = query.date
      ? new Date(`${query.date}T00:00:00.000Z`)
      : undefined;
    const dayEnd = dayStart
      ? new Date(dayStart.getTime() + 86_400_000)
      : undefined;
    return this.prisma.surgicalIntervention.findMany({
      where: {
        ...(query.operatingRoomId
          ? { operatingRoomId: query.operatingRoomId }
          : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(dayStart && dayEnd
          ? { scheduledAt: { gte: dayStart, lt: dayEnd } }
          : {}),
      },
      orderBy: [{ scheduledAt: "asc" }, { operatingRoomId: "asc" }],
    });
  }

  update(
    id: string,
    input: InterventionUpdate,
    actorUserId: string,
  ): Promise<SurgicalIntervention> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT "id" FROM "surgical_interventions" WHERE "id" = ${id} FOR UPDATE
      `);
      if (!locked.length) throw new NotFoundError("Intervention");
      const current = await tx.surgicalIntervention.findUnique({
        where: { id },
      });
      if (!current) throw new NotFoundError("Intervention");
      if (current.status !== "PLANNED" && !input.status)
        throw new InvalidInterventionTransitionError();
      if (
        input.status &&
        !canTransitionInterventionStatus(current.status, input.status)
      ) {
        throw new InvalidInterventionTransitionError();
      }
      const next = { ...current, ...input };
      await this.lockRooms(tx, [current.operatingRoomId, next.operatingRoomId]);
      if (
        !(await tx.operatingRoom.findUnique({
          where: { id: next.operatingRoomId },
          select: { id: true },
        }))
      ) {
        throw new NotFoundError("Salle de bloc");
      }
      if (
        input.patientId &&
        !(await tx.patient.findUnique({
          where: { id: input.patientId },
          select: { id: true },
        }))
      ) {
        throw new NotFoundError("Patient");
      }
      if (ACTIVE_STATUSES.includes(next.status))
        await this.assertNoOverlap(tx, next, id);
      const updated = await tx.surgicalIntervention.update({
        where: { id },
        data: input,
      });
      const action = input.status
        ? input.status === "CANCELLED"
          ? "CANCELLED"
          : "STATUS_CHANGED"
        : "UPDATED";
      await this.writeHistory(tx, updated, action, actorUserId);
      return updated;
    });
  }

  cancel(id: string, actorUserId: string): Promise<SurgicalIntervention> {
    return this.update(id, { status: "CANCELLED" }, actorUserId);
  }

  async history(id: string) {
    const exists = await this.prisma.surgicalIntervention.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) throw new NotFoundError("Intervention");
    return this.prisma.surgicalInterventionHistory.findMany({
      where: { interventionId: id },
      orderBy: { createdAt: "desc" },
    });
  }

  private async lockRooms(
    tx: Prisma.TransactionClient,
    roomIds: string[],
  ): Promise<void> {
    for (const id of [...new Set(roomIds)].sort()) {
      await tx.$queryRaw(
        Prisma.sql`SELECT "id" FROM "operating_rooms" WHERE "id" = ${id} FOR UPDATE`,
      );
    }
  }

  private async assertNoOverlap(
    tx: Prisma.TransactionClient,
    candidate: Pick<
      InterventionInput,
      "operatingRoomId" | "scheduledAt" | "durationMinutes"
    > & { status?: InterventionStatus },
    excludeId: string | null,
  ): Promise<void> {
    if (candidate.status && !ACTIVE_STATUSES.includes(candidate.status)) return;
    const end = new Date(
      candidate.scheduledAt.getTime() + candidate.durationMinutes * 60_000,
    );
    const conflicts = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT "id" FROM "surgical_interventions"
      WHERE "operating_room_id" = ${candidate.operatingRoomId}
        AND "status" IN ('PLANNED'::"InterventionStatus", 'IN_PROGRESS'::"InterventionStatus")
        AND "scheduled_at" < ${end}
        AND "scheduled_at" + ("duration_minutes" * INTERVAL '1 minute') > ${candidate.scheduledAt}
        AND (${excludeId}::text IS NULL OR "id" <> ${excludeId})
      LIMIT 1
    `);
    if (conflicts.length) {
      throw new ConflictError(
        "La salle est déjà réservée sur ce créneau.",
        "ROOM_SCHEDULE_CONFLICT",
      );
    }
  }

  private async writeHistory(
    tx: Prisma.TransactionClient,
    intervention: SurgicalIntervention,
    action: "CREATED" | "UPDATED" | "STATUS_CHANGED" | "CANCELLED",
    actorUserId: string,
  ): Promise<void> {
    await tx.surgicalInterventionHistory.create({
      data: {
        interventionId: intervention.id,
        action,
        snapshot: JSON.parse(
          JSON.stringify(intervention),
        ) as Prisma.InputJsonValue,
        actorUserId,
      },
    });
  }
}
