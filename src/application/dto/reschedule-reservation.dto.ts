export interface RescheduleReservationDto {
  scheduledAt: Date;
  durationMinutes?: number | undefined;
  roomId?: string | null | undefined;
}
