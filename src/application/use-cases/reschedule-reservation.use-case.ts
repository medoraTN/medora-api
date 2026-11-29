import { ConflictError } from "../../domain/errors/conflict-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import { ValidationError } from "../../domain/errors/domain-error";
import type { ReservationRepository } from "../../domain/repositories/reservation.repository";
import {
  canTransitionReservationStatus,
  isTerminalReservationStatus,
} from "../../domain/value-objects/reservation-status.vo";
import type { RescheduleReservationDto } from "../dto/reschedule-reservation.dto";

export class RescheduleReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(id: string, input: RescheduleReservationDto, actorUserId: string) {
    const current = await this.reservations.findById(id);
    if (!current) throw new NotFoundError("Réservation");
    if (isTerminalReservationStatus(current.status)) {
      throw new ConflictError(
        "Une réservation annulée ou terminée ne peut pas être reportée.",
        "INVALID_RESERVATION_TRANSITION",
      );
    }
    if (!Number.isFinite(input.scheduledAt.getTime()) || input.scheduledAt <= this.now()) {
      throw new ValidationError("La date de réservation doit être dans le futur.", [
        { field: "scheduledAt", message: "La date de réservation doit être dans le futur." },
      ]);
    }

    const roomId = input.roomId !== undefined ? input.roomId : current.roomId;
    if (current.serviceType === "OR" && !roomId) {
      throw new ValidationError("Une salle de bloc est requise pour une réservation OR.", [
        { field: "roomId", message: "Une salle de bloc est requise pour une réservation OR." },
      ]);
    }

    const nextStatus =
      current.status === "POSTPONED" ||
      canTransitionReservationStatus(current.status, "POSTPONED")
        ? ("POSTPONED" as const)
        : current.status;

    if (
      nextStatus !== current.status &&
      !canTransitionReservationStatus(current.status, nextStatus)
    ) {
      throw new ConflictError(
        `Transition de réservation impossible : ${current.status} → ${nextStatus}.`,
        "INVALID_RESERVATION_TRANSITION",
      );
    }

    return this.reservations.update(
      id,
      {
        scheduledAt: input.scheduledAt,
        ...(input.durationMinutes !== undefined
          ? { durationMinutes: input.durationMinutes }
          : {}),
        ...(input.roomId !== undefined ? { roomId: input.roomId } : {}),
        previousScheduledAt: current.scheduledAt,
        status: nextStatus,
      },
      actorUserId,
      "RESCHEDULED",
    );
  }
}
