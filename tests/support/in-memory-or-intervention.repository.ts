import { randomUUID } from "node:crypto";
import type { OrIntervention } from "../../src/domain/entities/or-intervention.entity";
import { isActiveOrInterventionStatus } from "../../src/domain/entities/or-intervention.entity";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import type {
  CreateOrInterventionRecord,
  OrInterventionListQuery,
  OrInterventionRepository,
} from "../../src/domain/repositories/or-intervention.repository";

function utcDayRange(date: string): { start: Date; end: Date } {
  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

export class InMemoryOrInterventionRepository implements OrInterventionRepository {
  private readonly records = new Map<string, OrIntervention>();

  async create(record: CreateOrInterventionRecord): Promise<OrIntervention> {
    const now = new Date();
    const intervention: OrIntervention = {
      id: randomUUID(),
      patientId: record.patientId,
      roomName: record.roomName,
      surgeon: record.surgeon,
      scheduledAt: record.scheduledAt,
      durationMinutes: record.durationMinutes,
      status: record.status ?? "PLANNED",
      internalNotes: record.internalNotes,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(intervention.id, intervention);
    return intervention;
  }

  async findById(id: string): Promise<OrIntervention | null> {
    return this.records.get(id) ?? null;
  }

  async list(query: OrInterventionListQuery = {}): Promise<OrIntervention[]> {
    const range = query.date ? utcDayRange(query.date) : null;
    return [...this.records.values()]
      .filter((item) => {
        if (query.status && item.status !== query.status) return false;
        if (query.activeOnly && !isActiveOrInterventionStatus(item.status)) return false;
        if (range && (item.scheduledAt < range.start || item.scheduledAt >= range.end)) return false;
        return true;
      })
      .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  }

  async update(
    id: string,
    patch: Partial<
      Pick<OrIntervention, "roomName" | "surgeon" | "scheduledAt" | "durationMinutes" | "status" | "internalNotes">
    >,
  ): Promise<OrIntervention> {
    const current = this.records.get(id);
    if (!current) throw new NotFoundError("Intervention");
    const updated = { ...current, ...patch, updatedAt: new Date() };
    this.records.set(id, updated);
    return updated;
  }
}
