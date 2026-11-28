import type { TrackingItem, TrackingService } from "../../domain/entities/tracking-item.entity";
import { isActiveOrInterventionStatus } from "../../domain/entities/or-intervention.entity";
import type { BedRepository } from "../../domain/repositories/bed.repository";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";
import type { OrInterventionRepository } from "../../domain/repositories/or-intervention.repository";

export interface ListTrackingQuery {
  service?: TrackingService;
  status?: string;
  date?: string;
}

export class ListTrackingUseCase {
  constructor(
    private readonly icuStays: IcuStayRepository,
    private readonly interventions: OrInterventionRepository,
    private readonly beds: BedRepository,
  ) {}

  async execute(query: ListTrackingQuery = {}): Promise<TrackingItem[]> {
    const items: TrackingItem[] = [];
    const includeIcu = !query.service || query.service === "ICU";
    const includeOr = !query.service || query.service === "OR";
    const date = query.date ?? new Date().toISOString().slice(0, 10);

    if (includeIcu) {
      const stays = await this.icuStays.list({ activeOnly: true });
      const beds = await this.beds.list({ unitKind: "ICU" });
      const bedCodes = new Map(beds.map((bed) => [bed.id, bed.code]));
      for (const stay of stays) {
        items.push({
          id: stay.id,
          kind: "ICU",
          patientId: stay.patientId,
          location: bedCodes.get(stay.bedId) ?? stay.bedId,
          status: stay.condition,
          lastComment: stay.internalNotes,
          occurredAt: stay.admittedAt,
        });
      }
    }

    if (includeOr) {
      const interventions = await this.interventions.list({ date, activeOnly: true });
      for (const intervention of interventions) {
        if (!isActiveOrInterventionStatus(intervention.status)) continue;
        items.push({
          id: intervention.id,
          kind: "OR",
          patientId: intervention.patientId,
          location: intervention.roomName,
          status: intervention.status,
          lastComment: intervention.internalNotes,
          occurredAt: intervention.scheduledAt,
        });
      }
    }

    const status = query.status?.trim().toUpperCase();
    const filtered = status
      ? items.filter((item) => item.status.toUpperCase() === status)
      : items;

    return filtered.sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  }
}
