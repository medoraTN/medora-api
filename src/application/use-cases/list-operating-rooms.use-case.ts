import type { OperatingRoomRepository } from "../../domain/repositories/operating-room.repository";

export class ListOperatingRoomsUseCase {
  constructor(private readonly rooms: OperatingRoomRepository) {}
  execute() {
    return this.rooms.list();
  }
}
