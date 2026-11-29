import type { OperatingRoomStatus } from "../../domain/entities/operating-room.entity";
import type { OperatingRoomRepository } from "../../domain/repositories/operating-room.repository";

export class CreateOperatingRoomUseCase {
  constructor(private readonly rooms: OperatingRoomRepository) {}
  execute(input: {
    name: string;
    service: string;
    status?: OperatingRoomStatus;
  }) {
    return this.rooms.create({
      name: input.name.trim(),
      service: input.service.trim(),
      ...(input.status ? { status: input.status } : {}),
    });
  }
}
