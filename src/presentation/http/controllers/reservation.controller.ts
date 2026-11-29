import type { Request, Response } from "express";
import type { CancelReservationUseCase } from "../../../application/use-cases/cancel-reservation.use-case";
import type { CreateReservationUseCase } from "../../../application/use-cases/create-reservation.use-case";
import type { ListReservationHistoryUseCase } from "../../../application/use-cases/list-reservation-history.use-case";
import type { ListReservationRemindersUseCase } from "../../../application/use-cases/list-reservation-reminders.use-case";
import type { ListReservationSlotsUseCase } from "../../../application/use-cases/list-reservation-slots.use-case";
import type { ListReservationsUseCase } from "../../../application/use-cases/list-reservations.use-case";
import type { RescheduleReservationUseCase } from "../../../application/use-cases/reschedule-reservation.use-case";
import type { UpdateReservationUseCase } from "../../../application/use-cases/update-reservation.use-case";
import { UnauthenticatedError } from "../../../domain/errors/auth-errors";
import type { UpdateReservationRecord } from "../../../domain/repositories/reservation.repository";
import {
  cancelReservationSchema,
  createReservationSchema,
  listReservationRemindersQuerySchema,
  listReservationSlotsQuerySchema,
  listReservationsQuerySchema,
  reservationIdParamsSchema,
  rescheduleReservationSchema,
  updateReservationSchema,
} from "../validators/reservation.validator";

export class ReservationController {
  constructor(
    private readonly createReservation: CreateReservationUseCase,
    private readonly listReservations: ListReservationsUseCase,
    private readonly listReminders: ListReservationRemindersUseCase,
    private readonly listSlots: ListReservationSlotsUseCase,
    private readonly updateReservation: UpdateReservationUseCase,
    private readonly rescheduleReservation: RescheduleReservationUseCase,
    private readonly cancelReservation: CancelReservationUseCase,
    private readonly listHistory: ListReservationHistoryUseCase,
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = createReservationSchema.parse(req.body);
    const reservation = await this.createReservation.execute(input, this.actorId(req));
    res.status(201).json({ reservation });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const query = listReservationsQuerySchema.parse(req.query);
    const items = await this.listReservations.execute(
      Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined)),
    );
    res.status(200).json({ items });
  };

  reminders = async (req: Request, res: Response): Promise<void> => {
    const query = listReservationRemindersQuerySchema.parse(req.query);
    const items = await this.listReminders.execute(
      Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined)),
    );
    res.status(200).json({ items });
  };

  slots = async (req: Request, res: Response): Promise<void> => {
    const query = listReservationSlotsQuerySchema.parse(req.query);
    const items = await this.listSlots.execute({
      date: query.date,
      serviceType: query.serviceType,
      durationMinutes: query.durationMinutes,
      ...(query.roomId ? { roomId: query.roomId } : {}),
      ...(query.excludeReservationId
        ? { excludeReservationId: query.excludeReservationId }
        : {}),
    });
    res.status(200).json({ items });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = reservationIdParamsSchema.parse(req.params);
    const update = updateReservationSchema.parse(req.body);
    const cleanUpdate = Object.fromEntries(
      Object.entries(update).filter(([, value]) => value !== undefined),
    ) as UpdateReservationRecord;
    const reservation = await this.updateReservation.execute(
      id,
      cleanUpdate,
      this.actorId(req),
    );
    res.status(200).json({ reservation });
  };

  reschedule = async (req: Request, res: Response): Promise<void> => {
    const { id } = reservationIdParamsSchema.parse(req.params);
    const input = rescheduleReservationSchema.parse(req.body);
    const reservation = await this.rescheduleReservation.execute(
      id,
      input,
      this.actorId(req),
    );
    res.status(200).json({ reservation });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const { id } = reservationIdParamsSchema.parse(req.params);
    const body = cancelReservationSchema.parse(req.body ?? {});
    const reservation = await this.cancelReservation.execute(
      id,
      this.actorId(req),
      body.reason ?? null,
    );
    res.status(200).json({ reservation });
  };

  history = async (req: Request, res: Response): Promise<void> => {
    const { id } = reservationIdParamsSchema.parse(req.params);
    const items = await this.listHistory.execute(id);
    res.status(200).json({ items });
  };

  private actorId(req: Request): string {
    if (!req.auth) throw new UnauthenticatedError();
    return req.auth.userId;
  }
}
