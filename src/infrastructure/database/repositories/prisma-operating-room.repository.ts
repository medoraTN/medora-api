import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  OperatingRoom,
  OperatingRoomStatus,
} from "../../../domain/entities/operating-room.entity";
import { ConflictError } from "../../../domain/errors/conflict-error";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import type { OperatingRoomRepository } from "../../../domain/repositories/operating-room.repository";

export class PrismaOperatingRoomRepository implements OperatingRoomRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: {
    name: string;
    service: string;
    status?: OperatingRoomStatus;
  }): Promise<OperatingRoom> {
    try {
      return await this.prisma.operatingRoom.create({ data: input });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictError("Une salle de bloc porte déjà ce nom.");
      }
      throw error;
    }
  }

  list(): Promise<OperatingRoom[]> {
    return this.prisma.operatingRoom.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
  }

  async updateStatus(
    id: string,
    status: OperatingRoomStatus,
  ): Promise<OperatingRoom> {
    try {
      return await this.prisma.operatingRoom.update({
        where: { id },
        data: { status },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
      ) {
        throw new NotFoundError("Salle de bloc");
      }
      throw error;
    }
  }
}
