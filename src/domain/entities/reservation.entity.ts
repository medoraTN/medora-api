export const RESERVATION_SERVICE_TYPES = [
  "CONSULTATION",
  "EXAM",
  "LAB",
  "IMAGING",
  "OR",
] as const;
export type ReservationServiceType = (typeof RESERVATION_SERVICE_TYPES)[number];

export const RESERVATION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "POSTPONED",
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const RESERVATION_HISTORY_ACTIONS = [
  "CREATED",
  "UPDATED",
  "RESCHEDULED",
  "STATUS_CHANGED",
  "CANCELLED",
] as const;
export type ReservationHistoryAction = (typeof RESERVATION_HISTORY_ACTIONS)[number];

/** Statuses that still occupy a créneau for overlap checks. */
export const ACTIVE_RESERVATION_STATUSES: readonly ReservationStatus[] = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "POSTPONED",
];

export interface Reservation {
  id: string;
  patientId: string;
  serviceType: ReservationServiceType;
  service: string;
  practitioner: string | null;
  examination: string | null;
  roomId: string | null;
  scheduledAt: Date;
  durationMinutes: number;
  status: ReservationStatus;
  cancelReason: string | null;
  previousScheduledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReservationHistory {
  id: string;
  reservationId: string;
  action: ReservationHistoryAction;
  snapshot: unknown;
  actorUserId: string;
  createdAt: Date;
}

export interface ReservationSlot {
  start: Date;
  end: Date;
  available: boolean;
}
