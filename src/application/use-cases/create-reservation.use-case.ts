import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type { ReservationRepository } from "../../domain/repositories/reservation.repository";
import { NotFoundError } from "../../domain/errors/not-found-error";
import { ValidationError } from "../../domain/errors/domain-error";
import { SERVICE_TYPE_LABELS } from "../../domain/value-objects/reservation-schedule.vo";
import type { CreateReservationDto } from "../dto/create-reservation.dto";

export class CreateReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly patients: PatientRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(input: CreateReservationDto, actorUserId: string) {
    if (!Number.isFinite(input.scheduledAt.getTime()) || input.scheduledAt <= this.now()) {
      throw new ValidationError("La date de réservation doit être dans le futur.", [
        { field: "scheduledAt", message: "La date de réservation doit être dans le futur." },
      ]);
    }
    if (input.serviceType === "OR" && !input.roomId) {
      throw new ValidationError("Une salle de bloc est requise pour une réservation OR.", [
        { field: "roomId", message: "Une salle de bloc est requise pour une réservation OR." },
      ]);
    }
    if (!(await this.patients.findById(input.patientId))) throw new NotFoundError("Patient");

    const service =
      input.service?.trim() ||
      SERVICE_TYPE_LABELS[input.serviceType] ||
      input.serviceType;

    return this.reservations.create(
      {
        patientId: input.patientId,
        serviceType: input.serviceType,
        service,
        practitioner: input.practitioner ?? null,
        examination: input.examination ?? null,
        roomId: input.roomId ?? null,
        scheduledAt: input.scheduledAt,
        durationMinutes: input.durationMinutes,
        status: "PENDING",
      },
      actorUserId,
    );
  }
}
