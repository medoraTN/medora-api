import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import { ValidationError } from "../../domain/errors/domain-error";
import type {
  ReservationRepository,
  UpdateReservationRecord,
} from "../../domain/repositories/reservation.repository";
import {
  canTransitionReservationStatus,
  isTerminalReservationStatus,
} from "../../domain/value-objects/reservation-status.vo";

export class UpdateReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(id: string, update: UpdateReservationRecord, actorUserId: string) {
    const current = await this.reservations.findById(id);
    if (!current) throw new NotFoundError("Réservation");

    if (isTerminalReservationStatus(current.status)) {
      throw new ConflictError(
        "Une réservation annulée ou terminée ne peut plus être modifiée.",
        "INVALID_RESERVATION_TRANSITION",
      );
    }
    if (
      update.scheduledAt &&
      (!Number.isFinite(update.scheduledAt.getTime()) || update.scheduledAt <= this.now())
    ) {
      throw new ValidationError("La date de réservation doit être dans le futur.", [
        { field: "scheduledAt", message: "La date de réservation doit être dans le futur." },
      ]);
    }
    const nextType = update.serviceType ?? current.serviceType;
    const nextRoom = update.roomId !== undefined ? update.roomId : current.roomId;
    if (nextType === "OR" && !nextRoom) {
      throw new ValidationError("Une salle de bloc est requise pour une réservation OR.", [
        { field: "roomId", message: "Une salle de bloc est requise pour une réservation OR." },
      ]);
    }
    if (
      update.status &&
      update.status !== current.status &&
      !canTransitionReservationStatus(current.status, update.status)
    ) {
      throw new ConflictError(
        `Transition de réservation impossible : ${current.status} → ${update.status}.`,
        "INVALID_RESERVATION_TRANSITION",
      );
    }

    const action =
      update.status && update.status !== current.status
        ? update.status === "CANCELLED"
          ? ("CANCELLED" as const)
          : ("STATUS_CHANGED" as const)
        : ("UPDATED" as const);

    return this.reservations.update(id, update, actorUserId, action);
  }
}
