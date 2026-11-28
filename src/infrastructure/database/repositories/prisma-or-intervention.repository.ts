import type { PrismaClient } from "@prisma/client";
import type { OrIntervention } from "../../../domain/entities/or-intervention.entity";
import { ACTIVE_OR_INTERVENTION_STATUSES } from "../../../domain/entities/or-intervention.entity";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import type {
  CreateOrInterventionRecord,
  OrInterventionListQuery,
  OrInterventionRepository,
} from "../../../domain/repositories/or-intervention.repository";

function utcDayRange(date: string): { start: Date; end: Date } {
  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

export class PrismaOrInterventionRepository implements OrInterventionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(record: CreateOrInterventionRecord): Promise<OrIntervention> {
    return this.prisma.orIntervention.create({
      data: {
        patientId: record.patientId,
        roomName: record.roomName,
        surgeon: record.surgeon,
        scheduledAt: record.scheduledAt,
        durationMinutes: record.durationMinutes,
        status: record.status ?? "PLANNED",
        internalNotes: record.internalNotes,
      },
    });
  }

  findById(id: string): Promise<OrIntervention | null> {
    return this.prisma.orIntervention.findUnique({ where: { id } });
  }

  list(query: OrInterventionListQuery = {}): Promise<OrIntervention[]> {
    const range = query.date ? utcDayRange(query.date) : null;
    return this.prisma.orIntervention.findMany({
      where: {
        ...(query.status
          ? { status: query.status }
          : query.activeOnly
            ? { status: { in: [...ACTIVE_OR_INTERVENTION_STATUSES] } }
            : {}),
        ...(range ? { scheduledAt: { gte: range.start, lt: range.end } } : {}),
      },
      orderBy: { scheduledAt: "asc" },
    });
  }

  async update(
    id: string,
    patch: Partial<
      Pick<OrIntervention, "roomName" | "surgeon" | "scheduledAt" | "durationMinutes" | "status" | "internalNotes">
    >,
  ): Promise<OrIntervention> {
    try {
      return await this.prisma.orIntervention.update({ where: { id }, data: patch });
    } catch {
      throw new NotFoundError("Intervention");
    }
  }
}
