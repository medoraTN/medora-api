import type { TrackingItem, TrackingService } from "../../domain/entities/tracking-item.entity";
import type { BedRepository } from "../../domain/repositories/bed.repository";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";
import type { InterventionRepository } from "../../domain/repositories/intervention.repository";
import type { OperatingRoomRepository } from "../../domain/repositories/operating-room.repository";

const ACTIVE_OR_STATUSES = new Set(["PLANNED", "IN_PROGRESS"]);

export interface ListTrackingQuery {
  service?: TrackingService;
  status?: string;
  date?: string;
}

export class ListTrackingUseCase {
  constructor(
    private readonly icuStays: IcuStayRepository,
    private readonly interventions: InterventionRepository,
    private readonly operatingRooms: OperatingRoomRepository,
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
      const rooms = await this.operatingRooms.list();
      const roomNames = new Map(rooms.map((room) => [room.id, room.name]));
      const interventions = await this.interventions.list({ date });
      for (const intervention of interventions) {
        if (!ACTIVE_OR_STATUSES.has(intervention.status)) continue;
        items.push({
          id: intervention.id,
          kind: "OR",
          patientId: intervention.patientId,
          location: roomNames.get(intervention.operatingRoomId) ?? intervention.operatingRoomId,
          status: intervention.status,
          lastComment: intervention.surgeon,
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
