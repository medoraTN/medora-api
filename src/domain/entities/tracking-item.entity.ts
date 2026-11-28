export const TRACKING_SERVICES = ["ICU", "OR"] as const;
export type TrackingService = (typeof TRACKING_SERVICES)[number];

/** Unified operational row for the Bloc + ICU follow-up view. */
export interface TrackingItem {
  id: string;
  kind: TrackingService;
  patientId: string;
  location: string;
  status: string;
  lastComment: string | null;
  occurredAt: Date;
}
