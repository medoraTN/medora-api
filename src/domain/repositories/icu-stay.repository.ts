import type { IcuCondition, IcuStay, IcuStayEvent } from "../entities/icu-stay.entity";

export type CreateIcuStayRecord = Omit<
  IcuStay,
  "id" | "createdAt" | "updatedAt" | "dischargedAt" | "dischargedById"
> & {
  dischargedAt?: Date | null;
  dischargedById?: string | null;
};

export interface AdmitIcuStayInput {
  patientId: string;
  bedId: string;
  condition: IcuCondition;
  internalNotes: string | null;
  actorUserId: string;
}

export interface IcuStayListQuery {
  activeOnly?: boolean;
}

export interface IcuStayRepository {
  admit(input: AdmitIcuStayInput): Promise<IcuStay>;
  findById(id: string): Promise<IcuStay | null>;
  findActiveByPatientId(patientId: string): Promise<IcuStay | null>;
  findActiveByBedId(bedId: string): Promise<IcuStay | null>;
  list(query?: IcuStayListQuery): Promise<IcuStay[]>;
  updateCondition(id: string, condition: IcuCondition, actorUserId: string): Promise<IcuStay>;
  updateNotes(id: string, internalNotes: string | null, actorUserId: string): Promise<IcuStay>;
  discharge(id: string, actorUserId: string): Promise<IcuStay>;
  listHistory(stayId: string): Promise<IcuStayEvent[]>;
}
