export const ICU_CONDITIONS = ["STABLE", "WATCH", "CRITICAL"] as const;
export type IcuCondition = (typeof ICU_CONDITIONS)[number];

export const ICU_STAY_EVENTS = ["ADMITTED", "DISCHARGED", "CONDITION_CHANGED", "NOTES_UPDATED"] as const;
export type IcuStayEventType = (typeof ICU_STAY_EVENTS)[number];

export interface IcuStay {
  id: string;
  patientId: string;
  bedId: string;
  condition: IcuCondition;
  internalNotes: string | null;
  admittedAt: Date;
  dischargedAt: Date | null;
  admittedById: string;
  dischargedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IcuStayEvent {
  id: string;
  stayId: string;
  event: IcuStayEventType;
  previousCondition: IcuCondition | null;
  condition: IcuCondition | null;
  notes: string | null;
  actorUserId: string;
  createdAt: Date;
}
