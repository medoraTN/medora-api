import { randomUUID } from "node:crypto";
import type {
  InterventionHistoryAction,
  SurgicalIntervention,
  SurgicalInterventionHistory,
} from "../../src/domain/entities/intervention.entity";
import { ConflictError } from "../../src/domain/errors/conflict-error";
import { InvalidInterventionTransitionError } from "../../src/domain/errors/invalid-intervention-transition-error";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import { canTransitionInterventionStatus } from "../../src/domain/value-objects/intervention-status.vo";
import type {
  InterventionInput,
  InterventionQuery,
  InterventionRepository,
  InterventionUpdate,
} from "../../src/domain/repositories/intervention.repository";
import type { InMemoryOperatingRoomRepository } from "./in-memory-operating-room.repository";

export class InMemoryInterventionRepository implements InterventionRepository {
  readonly records = new Map<string, SurgicalIntervention>();
  private readonly events: SurgicalInterventionHistory[] = [];
  constructor(private readonly rooms: InMemoryOperatingRoomRepository) {}

  async create(
    input: InterventionInput,
    actorUserId: string,
  ): Promise<SurgicalIntervention> {
    if (!this.rooms.records.has(input.operatingRoomId))
      throw new NotFoundError("Salle de bloc");
    this.assertNoOverlap(input, null);
    const now = new Date();
    const item: SurgicalIntervention = {
      id: randomUUID(),
      ...input,
      status: "PLANNED",
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(item.id, item);
    this.addHistory(item, "CREATED", actorUserId);
    return item;
  }
  async list(query: InterventionQuery): Promise<SurgicalIntervention[]> {
    return [...this.records.values()]
      .filter((item) => {
        if (
          query.operatingRoomId &&
          item.operatingRoomId !== query.operatingRoomId
        )
          return false;
        if (query.status && item.status !== query.status) return false;
        if (
          query.date &&
          item.scheduledAt.toISOString().slice(0, 10) !== query.date
        )
          return false;
        return true;
      })
      .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  }
  async update(
    id: string,
    input: InterventionUpdate,
    actorUserId: string,
  ): Promise<SurgicalIntervention> {
    const current = this.records.get(id);
    if (!current) throw new NotFoundError("Intervention");
    if (current.status !== "PLANNED" && !input.status)
      throw new InvalidInterventionTransitionError();
    if (
      input.status &&
      !canTransitionInterventionStatus(current.status, input.status)
    )
      throw new InvalidInterventionTransitionError();
    const next = { ...current, ...input };
    if (!this.rooms.records.has(next.operatingRoomId))
      throw new NotFoundError("Salle de bloc");
    if (next.status === "PLANNED" || next.status === "IN_PROGRESS")
      this.assertNoOverlap(next, id);
    const updated = { ...next, updatedAt: new Date() };
    this.records.set(id, updated);
    const action: InterventionHistoryAction =
      input.status === "CANCELLED"
        ? "CANCELLED"
        : input.status
          ? "STATUS_CHANGED"
          : "UPDATED";
    this.addHistory(updated, action, actorUserId);
    return updated;
  }
  cancel(id: string, actorUserId: string): Promise<SurgicalIntervention> {
    return this.update(id, { status: "CANCELLED" }, actorUserId);
  }
  async history(id: string): Promise<SurgicalInterventionHistory[]> {
    if (!this.records.has(id)) throw new NotFoundError("Intervention");
    return this.events.filter((event) => event.interventionId === id);
  }
  private assertNoOverlap(
    candidate: InterventionInput & { status?: string },
    excludeId: string | null,
  ): void {
    if (
      candidate.status &&
      candidate.status !== "PLANNED" &&
      candidate.status !== "IN_PROGRESS"
    )
      return;
    const start = candidate.scheduledAt.getTime();
    const end = start + candidate.durationMinutes * 60_000;
    const conflict = [...this.records.values()].some((item) => {
      if (
        item.id === excludeId ||
        item.operatingRoomId !== candidate.operatingRoomId ||
        !["PLANNED", "IN_PROGRESS"].includes(item.status)
      )
        return false;
      const otherStart = item.scheduledAt.getTime();
      const otherEnd = otherStart + item.durationMinutes * 60_000;
      return start < otherEnd && otherStart < end;
    });
    if (conflict)
      throw new ConflictError(
        "La salle est déjà réservée sur ce créneau.",
        "ROOM_SCHEDULE_CONFLICT",
      );
  }
  private addHistory(
    item: SurgicalIntervention,
    action: InterventionHistoryAction,
    actorUserId: string,
  ): void {
    this.events.push({
      id: randomUUID(),
      interventionId: item.id,
      action,
      snapshot: { ...item },
      actorUserId,
      createdAt: new Date(),
    });
  }
}
