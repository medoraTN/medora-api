import type { Request, Response } from "express";
import type { CreateOrInterventionUseCase } from "../../../application/use-cases/create-or-intervention.use-case";
import type { ListOrInterventionsUseCase } from "../../../application/use-cases/list-or-interventions.use-case";
import {
  createOrInterventionSchema,
  listOrInterventionsQuerySchema,
} from "../validators/or-intervention.validator";

export class OrInterventionController {
  constructor(
    private readonly createIntervention: CreateOrInterventionUseCase,
    private readonly listInterventions: ListOrInterventionsUseCase,
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = createOrInterventionSchema.parse(req.body);
    const intervention = await this.createIntervention.execute({
      patientId: input.patientId,
      roomName: input.roomName,
      surgeon: input.surgeon,
      scheduledAt: input.scheduledAt,
      durationMinutes: input.durationMinutes,
      ...(input.internalNotes !== undefined ? { internalNotes: input.internalNotes } : {}),
    });
    res.status(201).json({ intervention });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const parsed = listOrInterventionsQuerySchema.parse(req.query);
    const items = await this.listInterventions.execute({
      ...(parsed.date !== undefined ? { date: parsed.date } : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.activeOnly !== undefined ? { activeOnly: parsed.activeOnly } : {}),
    });
    res.status(200).json({ items });
  };
}
