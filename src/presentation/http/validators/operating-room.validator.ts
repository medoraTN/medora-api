import { z } from "zod";
import { OPERATING_ROOM_STATUSES } from "../../../domain/entities/operating-room.entity";

export const createOperatingRoomSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    service: z.string().trim().min(1).max(100),
    status: z.enum(OPERATING_ROOM_STATUSES).optional(),
  })
  .strict();

export const updateOperatingRoomStatusSchema = z
  .object({
    status: z.enum(OPERATING_ROOM_STATUSES),
  })
  .strict();

export const operatingRoomIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(128),
});
