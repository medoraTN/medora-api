import { randomUUID } from "node:crypto";
import type {
  OperatingRoom,
  OperatingRoomStatus,
} from "../../src/domain/entities/operating-room.entity";
import { ConflictError } from "../../src/domain/errors/conflict-error";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import type { OperatingRoomRepository } from "../../src/domain/repositories/operating-room.repository";

export class InMemoryOperatingRoomRepository implements OperatingRoomRepository {
  readonly records = new Map<string, OperatingRoom>();
  async create(input: {
    name: string;
    service: string;
    status?: OperatingRoomStatus;
  }): Promise<OperatingRoom> {
    if (
      [...this.records.values()].some(
        (room) => room.name.toLowerCase() === input.name.toLowerCase(),
      )
    ) {
      throw new ConflictError("Une salle porte déjà ce nom.");
    }
    const now = new Date();
    const room: OperatingRoom = {
      id: randomUUID(),
      name: input.name,
      service: input.service,
      status: input.status ?? "AVAILABLE",
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(room.id, room);
    return room;
  }
  async list(): Promise<OperatingRoom[]> {
    return [...this.records.values()];
  }
  async updateStatus(
    id: string,
    status: OperatingRoomStatus,
  ): Promise<OperatingRoom> {
    const room = this.records.get(id);
    if (!room) throw new NotFoundError("Salle de bloc");
    const updated = { ...room, status, updatedAt: new Date() };
    this.records.set(id, updated);
    return updated;
  }
}
