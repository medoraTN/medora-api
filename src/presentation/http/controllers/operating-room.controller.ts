import type { Request, Response } from "express";
import type { CreateOperatingRoomUseCase } from "../../../application/use-cases/create-operating-room.use-case";
import type { ListOperatingRoomsUseCase } from "../../../application/use-cases/list-operating-rooms.use-case";
import type { UpdateOperatingRoomStatusUseCase } from "../../../application/use-cases/update-operating-room-status.use-case";
import {
  createOperatingRoomSchema,
  operatingRoomIdParamsSchema,
  updateOperatingRoomStatusSchema,
} from "../validators/operating-room.validator";

export class OperatingRoomController {
  constructor(
    private readonly createRoom: CreateOperatingRoomUseCase,
    private readonly listRooms: ListOperatingRoomsUseCase,
    private readonly updateRoomStatus: UpdateOperatingRoomStatusUseCase,
  ) {}
  create = async (req: Request, res: Response): Promise<void> => {
    const parsed = createOperatingRoomSchema.parse(req.body);
    const input = {
      name: parsed.name,
      service: parsed.service,
      ...(parsed.status ? { status: parsed.status } : {}),
    };
    const room = await this.createRoom.execute(input);
    res.status(201).json({ room });
  };
  list = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ items: await this.listRooms.execute() });
  };
  updateStatus = async (req: Request, res: Response): Promise<void> => {
    const { id } = operatingRoomIdParamsSchema.parse(req.params);
    const { status } = updateOperatingRoomStatusSchema.parse(req.body);
    res
      .status(200)
      .json({ room: await this.updateRoomStatus.execute(id, status) });
  };
}
