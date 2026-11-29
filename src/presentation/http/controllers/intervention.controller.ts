import type { Request, Response } from "express";
import type { CancelInterventionUseCase } from "../../../application/use-cases/cancel-intervention.use-case";
import type { CreateInterventionUseCase } from "../../../application/use-cases/create-intervention.use-case";
import type { ListInterventionHistoryUseCase } from "../../../application/use-cases/list-intervention-history.use-case";
import type { ListInterventionsUseCase } from "../../../application/use-cases/list-interventions.use-case";
import type { UpdateInterventionUseCase } from "../../../application/use-cases/update-intervention.use-case";
import { UnauthenticatedError } from "../../../domain/errors/auth-errors";
import {
  createInterventionSchema,
  interventionIdParamsSchema,
  listInterventionsQuerySchema,
  updateInterventionSchema,
} from "../validators/intervention.validator";

export class InterventionController {
  constructor(
    private readonly createIntervention: CreateInterventionUseCase,
    private readonly listInterventions: ListInterventionsUseCase,
    private readonly updateIntervention: UpdateInterventionUseCase,
    private readonly cancelIntervention: CancelInterventionUseCase,
    private readonly listHistory: ListInterventionHistoryUseCase,
  ) {}
  create = async (req: Request, res: Response): Promise<void> => {
    const intervention = await this.createIntervention.execute(
      createInterventionSchema.parse(req.body),
      this.actorId(req),
    );
    res.status(201).json({ intervention });
  };
  list = async (req: Request, res: Response): Promise<void> => {
    const parsed = listInterventionsQuerySchema.parse(req.query);
    const query = Object.fromEntries(
      Object.entries(parsed).filter(([, value]) => value !== undefined),
    );
    const items = await this.listInterventions.execute(query);
    res.status(200).json({ items });
  };
  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = interventionIdParamsSchema.parse(req.params);
    const parsed = updateInterventionSchema.parse(req.body);
    const update = Object.fromEntries(
      Object.entries(parsed).filter(([, value]) => value !== undefined),
    );
    const intervention = await this.updateIntervention.execute(
      id,
      update,
      this.actorId(req),
    );
    res.status(200).json({ intervention });
  };
  cancel = async (req: Request, res: Response): Promise<void> => {
    const { id } = interventionIdParamsSchema.parse(req.params);
    res
      .status(200)
      .json({
        intervention: await this.cancelIntervention.execute(
          id,
          this.actorId(req),
        ),
      });
  };
  history = async (req: Request, res: Response): Promise<void> => {
    const { id } = interventionIdParamsSchema.parse(req.params);
    res.status(200).json({ items: await this.listHistory.execute(id) });
  };
  private actorId(req: Request): string {
    if (!req.auth) throw new UnauthenticatedError();
    return req.auth.userId;
  }
}
