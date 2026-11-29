import type { OperatingRoomStatus } from "../../domain/entities/operating-room.entity";
import type { OperatingRoomRepository } from "../../domain/repositories/operating-room.repository";

export class UpdateOperatingRoomStatusUseCase {
  constructor(private readonly rooms: OperatingRoomRepository) {}
  execute(id: string, status: OperatingRoomStatus) {
    return this.rooms.updateStatus(id, status);
  }
}
