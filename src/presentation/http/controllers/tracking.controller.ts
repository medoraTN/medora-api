import type { Request, Response } from "express";
import type { ListTrackingUseCase } from "../../../application/use-cases/list-tracking.use-case";
import { listTrackingQuerySchema } from "../validators/tracking.validator";

export class TrackingController {
  constructor(private readonly listTracking: ListTrackingUseCase) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const parsed = listTrackingQuerySchema.parse(req.query);
    const items = await this.listTracking.execute({
      ...(parsed.service !== undefined ? { service: parsed.service } : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.date !== undefined ? { date: parsed.date } : {}),
    });
    res.status(200).json({ items });
  };
}
