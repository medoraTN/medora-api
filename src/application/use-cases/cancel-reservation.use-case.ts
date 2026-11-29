import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { ReservationRepository } from "../../domain/repositories/reservation.repository";
import { canTransitionReservationStatus } from "../../domain/value-objects/reservation-status.vo";

export class CancelReservationUseCase {
  constructor(private readonly reservations: ReservationRepository) {}

  async execute(id: string, actorUserId: string, reason?: string | null) {
    const reservation = await this.reservations.findById(id);
    if (!reservation) throw new NotFoundError("Réservation");
    if (reservation.status === "CANCELLED") return reservation;
    if (!canTransitionReservationStatus(reservation.status, "CANCELLED")) {
      throw new ConflictError(
        "Cette réservation ne peut pas être annulée.",
        "INVALID_RESERVATION_TRANSITION",
      );
    }
    return this.reservations.updateStatus(
      id,
      "CANCELLED",
      actorUserId,
      reason?.trim() || null,
    );
  }
}
