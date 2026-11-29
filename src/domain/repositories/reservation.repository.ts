import type {
  Reservation,
  ReservationHistory,
  ReservationHistoryAction,
  ReservationServiceType,
  ReservationStatus,
} from "../entities/reservation.entity";

export type CreateReservationRecord = Omit<
  Reservation,
  "id" | "createdAt" | "updatedAt" | "cancelReason" | "previousScheduledAt"
> & {
  cancelReason?: string | null;
  previousScheduledAt?: Date | null;
};

export type UpdateReservationRecord = Partial<
  Pick<
    Reservation,
    | "serviceType"
    | "service"
    | "practitioner"
    | "examination"
    | "roomId"
    | "scheduledAt"
    | "durationMinutes"
    | "status"
    | "cancelReason"
    | "previousScheduledAt"
  >
>;

export interface ReservationListQuery {
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: ReservationStatus;
  serviceType?: ReservationServiceType;
  patientId?: string;
  roomId?: string;
}

export interface ReservationSlotQuery {
  date: string;
  serviceType: ReservationServiceType;
  durationMinutes: number;
  roomId?: string;
  excludeReservationId?: string;
}

export interface ReservationRepository {
  create(reservation: CreateReservationRecord, actorUserId: string): Promise<Reservation>;
  findById(id: string): Promise<Reservation | null>;
  listByPatient(patientId: string): Promise<Reservation[]>;
  list(query: ReservationListQuery): Promise<Reservation[]>;
  listOccupied(query: ReservationSlotQuery): Promise<Reservation[]>;
  update(
    id: string,
    data: UpdateReservationRecord,
    actorUserId: string,
    action?: ReservationHistoryAction,
  ): Promise<Reservation>;
  updateStatus(
    id: string,
    status: ReservationStatus,
    actorUserId: string,
    cancelReason?: string | null,
  ): Promise<Reservation>;
  history(id: string): Promise<ReservationHistory[]>;
}
