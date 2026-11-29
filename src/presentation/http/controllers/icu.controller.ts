import type { Request, Response } from "express";
import type { AdmitIcuStayUseCase } from "../../../application/use-cases/admit-icu-stay.use-case";
import type { DischargeIcuStayUseCase } from "../../../application/use-cases/discharge-icu-stay.use-case";
import type { ListIcuStayHistoryUseCase } from "../../../application/use-cases/list-icu-stay-history.use-case";
import type { ListIcuStaysUseCase } from "../../../application/use-cases/list-icu-stays.use-case";
import type { UpdateIcuConditionUseCase } from "../../../application/use-cases/update-icu-condition.use-case";
import type { UpdateIcuNotesUseCase } from "../../../application/use-cases/update-icu-notes.use-case";
import { UnauthenticatedError } from "../../../domain/errors/auth-errors";
import {
  admitIcuStaySchema,
  icuStayIdParamsSchema,
  listIcuStaysQuerySchema,
  updateIcuConditionSchema,
  updateIcuNotesSchema,
} from "../validators/icu.validator";

export class IcuController {
  constructor(
    private readonly admitIcuStay: AdmitIcuStayUseCase,
    private readonly listIcuStays: ListIcuStaysUseCase,
    private readonly updateIcuCondition: UpdateIcuConditionUseCase,
    private readonly updateIcuNotes: UpdateIcuNotesUseCase,
    private readonly dischargeIcuStay: DischargeIcuStayUseCase,
    private readonly listIcuStayHistory: ListIcuStayHistoryUseCase,
  ) {}

  admit = async (req: Request, res: Response): Promise<void> => {
    const input = admitIcuStaySchema.parse(req.body);
    const stay = await this.admitIcuStay.execute(
      {
        patientId: input.patientId,
        bedId: input.bedId,
        ...(input.condition !== undefined ? { condition: input.condition } : {}),
        ...(input.internalNotes !== undefined ? { internalNotes: input.internalNotes } : {}),
      },
      this.actorId(req),
    );
    res.status(201).json({ stay });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const parsed = listIcuStaysQuerySchema.parse(req.query);
    const items = await this.listIcuStays.execute({
      ...(parsed.activeOnly !== undefined ? { activeOnly: parsed.activeOnly } : {}),
    });
    res.status(200).json({ items });
  };

  updateCondition = async (req: Request, res: Response): Promise<void> => {
    const { id } = icuStayIdParamsSchema.parse(req.params);
    const { condition } = updateIcuConditionSchema.parse(req.body);
    const stay = await this.updateIcuCondition.execute(id, condition, this.actorId(req));
    res.status(200).json({ stay });
  };

  updateNotes = async (req: Request, res: Response): Promise<void> => {
    const { id } = icuStayIdParamsSchema.parse(req.params);
    const { internalNotes } = updateIcuNotesSchema.parse(req.body);
    const stay = await this.updateIcuNotes.execute(id, internalNotes, this.actorId(req));
    res.status(200).json({ stay });
  };

  discharge = async (req: Request, res: Response): Promise<void> => {
    const { id } = icuStayIdParamsSchema.parse(req.params);
    const stay = await this.dischargeIcuStay.execute(id, this.actorId(req));
    res.status(200).json({ stay });
  };

  history = async (req: Request, res: Response): Promise<void> => {
    const { id } = icuStayIdParamsSchema.parse(req.params);
    const items = await this.listIcuStayHistory.execute(id);
    res.status(200).json({ items });
  };

  private actorId(req: Request): string {
    if (!req.auth) throw new UnauthenticatedError();
    return req.auth.userId;
  }
}
