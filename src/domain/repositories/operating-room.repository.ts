import type {
  OperatingRoom,
  OperatingRoomStatus,
} from "../entities/operating-room.entity";

export interface OperatingRoomRepository {
  create(input: {
    name: string;
    service: string;
    status?: OperatingRoomStatus;
  }): Promise<OperatingRoom>;
  list(): Promise<OperatingRoom[]>;
  updateStatus(id: string, status: OperatingRoomStatus): Promise<OperatingRoom>;
}
