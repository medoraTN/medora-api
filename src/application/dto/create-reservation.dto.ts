import type { ReservationServiceType } from "../../domain/entities/reservation.entity";

export interface CreateReservationDto {
  patientId: string;
  serviceType: ReservationServiceType;
  service?: string | undefined;
  practitioner?: string | null | undefined;
  examination?: string | null | undefined;
  roomId?: string | null | undefined;
  scheduledAt: Date;
  durationMinutes: number;
}
