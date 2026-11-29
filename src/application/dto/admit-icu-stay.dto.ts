import type { IcuCondition } from "../../domain/entities/icu-stay.entity";

export interface AdmitIcuStayDto {
  patientId: string;
  bedId: string;
  condition?: IcuCondition;
  internalNotes?: string | null;
}
