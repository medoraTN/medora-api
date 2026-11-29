import { randomUUID } from "node:crypto";
import type { IcuCondition, IcuStay, IcuStayEvent } from "../../src/domain/entities/icu-stay.entity";
import { ConflictError } from "../../src/domain/errors/conflict-error";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import type {
  AdmitIcuStayInput,
  IcuStayListQuery,
  IcuStayRepository,
} from "../../src/domain/repositories/icu-stay.repository";

export class InMemoryIcuStayRepository implements IcuStayRepository {
  private readonly records = new Map<string, IcuStay>();
  private readonly history: IcuStayEvent[] = [];

  async admit(input: AdmitIcuStayInput): Promise<IcuStay> {
    if ([...this.records.values()].some((stay) => stay.patientId === input.patientId && !stay.dischargedAt)) {
      throw new ConflictError("Ce patient est déjà admis en ICU.", "PATIENT_ALREADY_IN_ICU");
    }
    if ([...this.records.values()].some((stay) => stay.bedId === input.bedId && !stay.dischargedAt)) {
      throw new ConflictError("Ce lit ICU a déjà un séjour actif.", "ICU_BED_OCCUPIED");
    }
    const now = new Date();
    const stay: IcuStay = {
      id: randomUUID(),
      patientId: input.patientId,
      bedId: input.bedId,
      condition: input.condition,
      internalNotes: input.internalNotes,
      admittedAt: now,
      dischargedAt: null,
      admittedById: input.actorUserId,
      dischargedById: null,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(stay.id, stay);
    this.history.push({
      id: randomUUID(),
      stayId: stay.id,
      event: "ADMITTED",
      previousCondition: null,
      condition: stay.condition,
      notes: stay.internalNotes,
      actorUserId: input.actorUserId,
      createdAt: now,
    });
    return stay;
  }

  async findById(id: string): Promise<IcuStay | null> {
    return this.records.get(id) ?? null;
  }

  async findActiveByPatientId(patientId: string): Promise<IcuStay | null> {
    return [...this.records.values()].find((stay) => stay.patientId === patientId && !stay.dischargedAt) ?? null;
  }

  async findActiveByBedId(bedId: string): Promise<IcuStay | null> {
    return [...this.records.values()].find((stay) => stay.bedId === bedId && !stay.dischargedAt) ?? null;
  }

  async list(query: IcuStayListQuery = {}): Promise<IcuStay[]> {
    return [...this.records.values()]
      .filter((stay) => (query.activeOnly ? !stay.dischargedAt : true))
      .sort((a, b) => b.admittedAt.getTime() - a.admittedAt.getTime());
  }

  async updateCondition(id: string, condition: IcuCondition, actorUserId: string): Promise<IcuStay> {
    const stay = this.records.get(id);
    if (!stay) throw new NotFoundError("Séjour ICU");
    if (stay.dischargedAt) {
      throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
    }
    const previousCondition = stay.condition;
    const updated = { ...stay, condition, updatedAt: new Date() };
    this.records.set(id, updated);
    this.history.push({
      id: randomUUID(),
      stayId: id,
      event: "CONDITION_CHANGED",
      previousCondition,
      condition,
      notes: null,
      actorUserId,
      createdAt: new Date(),
    });
    return updated;
  }

  async updateNotes(id: string, internalNotes: string | null, actorUserId: string): Promise<IcuStay> {
    const stay = this.records.get(id);
    if (!stay) throw new NotFoundError("Séjour ICU");
    if (stay.dischargedAt) {
      throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
    }
    const updated = { ...stay, internalNotes, updatedAt: new Date() };
    this.records.set(id, updated);
    this.history.push({
      id: randomUUID(),
      stayId: id,
      event: "NOTES_UPDATED",
      previousCondition: null,
      condition: null,
      notes: internalNotes,
      actorUserId,
      createdAt: new Date(),
    });
    return updated;
  }

  async discharge(id: string, actorUserId: string): Promise<IcuStay> {
    const stay = this.records.get(id);
    if (!stay) throw new NotFoundError("Séjour ICU");
    if (stay.dischargedAt) {
      throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
    }
    const now = new Date();
    const updated = { ...stay, dischargedAt: now, dischargedById: actorUserId, updatedAt: now };
    this.records.set(id, updated);
    this.history.push({
      id: randomUUID(),
      stayId: id,
      event: "DISCHARGED",
      previousCondition: stay.condition,
      condition: stay.condition,
      notes: stay.internalNotes,
      actorUserId,
      createdAt: now,
    });
    return updated;
  }

  async listHistory(stayId: string): Promise<IcuStayEvent[]> {
    return this.history
      .filter((entry) => entry.stayId === stayId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}
