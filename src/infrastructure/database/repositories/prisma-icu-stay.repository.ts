import { Prisma, type PrismaClient } from "@prisma/client";
import type { IcuCondition, IcuStay, IcuStayEvent } from "../../../domain/entities/icu-stay.entity";
import { ConflictError } from "../../../domain/errors/conflict-error";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import type {
  AdmitIcuStayInput,
  IcuStayListQuery,
  IcuStayRepository,
} from "../../../domain/repositories/icu-stay.repository";

export class PrismaIcuStayRepository implements IcuStayRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async admit(input: AdmitIcuStayInput): Promise<IcuStay> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const activePatient = await tx.icuStay.findFirst({
          where: { patientId: input.patientId, dischargedAt: null },
        });
        if (activePatient) {
          throw new ConflictError("Ce patient est déjà admis en ICU.", "PATIENT_ALREADY_IN_ICU");
        }
        const activeBed = await tx.icuStay.findFirst({
          where: { bedId: input.bedId, dischargedAt: null },
        });
        if (activeBed) {
          throw new ConflictError("Ce lit ICU a déjà un séjour actif.", "ICU_BED_OCCUPIED");
        }

        const stay = await tx.icuStay.create({
          data: {
            patientId: input.patientId,
            bedId: input.bedId,
            condition: input.condition,
            internalNotes: input.internalNotes,
            admittedById: input.actorUserId,
          },
        });
        await tx.icuStayHistory.create({
          data: {
            stayId: stay.id,
            event: "ADMITTED",
            condition: stay.condition,
            notes: stay.internalNotes,
            actorUserId: input.actorUserId,
          },
        });
        return stay;
      });
    } catch (error) {
      if (error instanceof ConflictError) throw error;
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictError("Ce patient est déjà admis en ICU.", "PATIENT_ALREADY_IN_ICU");
      }
      throw error;
    }
  }

  findById(id: string): Promise<IcuStay | null> {
    return this.prisma.icuStay.findUnique({ where: { id } });
  }

  findActiveByPatientId(patientId: string): Promise<IcuStay | null> {
    return this.prisma.icuStay.findFirst({ where: { patientId, dischargedAt: null } });
  }

  findActiveByBedId(bedId: string): Promise<IcuStay | null> {
    return this.prisma.icuStay.findFirst({ where: { bedId, dischargedAt: null } });
  }

  list(query: IcuStayListQuery = {}): Promise<IcuStay[]> {
    return this.prisma.icuStay.findMany({
      ...(query.activeOnly ? { where: { dischargedAt: null } } : {}),
      orderBy: { admittedAt: "desc" },
    });
  }

  async updateCondition(id: string, condition: IcuCondition, actorUserId: string): Promise<IcuStay> {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.icuStay.findUnique({ where: { id } });
      if (!stay) throw new NotFoundError("Séjour ICU");
      if (stay.dischargedAt) {
        throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
      }
      const updated = await tx.icuStay.update({ where: { id }, data: { condition } });
      await tx.icuStayHistory.create({
        data: {
          stayId: id,
          event: "CONDITION_CHANGED",
          previousCondition: stay.condition,
          condition,
          actorUserId,
        },
      });
      return updated;
    });
  }

  async updateNotes(id: string, internalNotes: string | null, actorUserId: string): Promise<IcuStay> {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.icuStay.findUnique({ where: { id } });
      if (!stay) throw new NotFoundError("Séjour ICU");
      if (stay.dischargedAt) {
        throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
      }
      const updated = await tx.icuStay.update({ where: { id }, data: { internalNotes } });
      await tx.icuStayHistory.create({
        data: {
          stayId: id,
          event: "NOTES_UPDATED",
          notes: internalNotes,
          actorUserId,
        },
      });
      return updated;
    });
  }

  async discharge(id: string, actorUserId: string): Promise<IcuStay> {
    return this.prisma.$transaction(async (tx) => {
      const stay = await tx.icuStay.findUnique({ where: { id } });
      if (!stay) throw new NotFoundError("Séjour ICU");
      if (stay.dischargedAt) {
        throw new ConflictError("Ce séjour ICU est déjà clos.", "ICU_STAY_ALREADY_DISCHARGED");
      }
      const updated = await tx.icuStay.update({
        where: { id },
        data: { dischargedAt: new Date(), dischargedById: actorUserId },
      });
      await tx.icuStayHistory.create({
        data: {
          stayId: id,
          event: "DISCHARGED",
          previousCondition: stay.condition,
          condition: stay.condition,
          notes: stay.internalNotes,
          actorUserId,
        },
      });
      return updated;
    });
  }

  listHistory(stayId: string): Promise<IcuStayEvent[]> {
    return this.prisma.icuStayHistory.findMany({
      where: { stayId },
      orderBy: { createdAt: "desc" },
    });
  }
}
