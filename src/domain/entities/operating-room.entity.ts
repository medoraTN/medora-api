export const OPERATING_ROOM_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "PREPARING",
  "CLEANING",
  "MAINTENANCE",
] as const;
export type OperatingRoomStatus = (typeof OPERATING_ROOM_STATUSES)[number];

export interface OperatingRoom {
  id: string;
  name: string;
  service: string;
  status: OperatingRoomStatus;
  createdAt: Date;
  updatedAt: Date;
}
