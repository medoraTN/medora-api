import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  ClinicalNote,
  MedicalRecord,
  MedicalRecordWithNotes,
} from "../../../domain/entities/medical-record.entity";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import type {
  CreateClinicalNoteRecord,
  CreateMedicalRecordRecord,
  MedicalRecordRepository,
  UpdateMedicalRecordRecord,
} from "../../../domain/repositories/medical-record.repository";

const noteInclude = {
  author: { select: { id: true, firstName: true, lastName: true } },
} as const;

function mapNote(note: {
  id: string;
  medicalRecordId: string;
  content: string;
  authorId: string;
  createdAt: Date;
  author: { id: string; firstName: string; lastName: string };
}): ClinicalNote {
  return {
    id: note.id,
    medicalRecordId: note.medicalRecordId,
    content: note.content,
    authorId: note.authorId,
    author: note.author,
    createdAt: note.createdAt,
  };
}

export class PrismaMedicalRecordRepository implements MedicalRecordRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByPatientId(patientId: string): Promise<MedicalRecord | null> {
    return this.prisma.medicalRecord.findUnique({ where: { patientId } });
  }

  async findByPatientIdWithNotes(patientId: string): Promise<MedicalRecordWithNotes | null> {
    const record = await this.prisma.medicalRecord.findUnique({
      where: { patientId },
      include: {
        notes: { include: noteInclude, orderBy: { createdAt: "asc" } },
      },
    });
    if (!record) return null;
    return {
      id: record.id,
      patientId: record.patientId,
      admissionReason: record.admissionReason,
      allergies: record.allergies,
      essentialHistory: record.essentialHistory,
      diagnosis: record.diagnosis,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      notes: record.notes.map(mapNote),
    };
  }

  async create(record: CreateMedicalRecordRecord): Promise<MedicalRecord> {
    try {
      return await this.prisma.medicalRecord.create({ data: record });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new NotFoundError("Patient");
      }
      throw error;
    }
  }

  async update(id: string, data: UpdateMedicalRecordRecord): Promise<MedicalRecord> {
    try {
      return await this.prisma.medicalRecord.update({ where: { id }, data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new NotFoundError("Dossier médical");
      }
      throw error;
    }
  }

  async addNote(note: CreateClinicalNoteRecord): Promise<ClinicalNote> {
    try {
      const created = await this.prisma.clinicalNote.create({
        data: note,
        include: noteInclude,
      });
      return mapNote(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new NotFoundError("Dossier médical");
      }
      throw error;
    }
  }

  async listNotes(medicalRecordId: string): Promise<ClinicalNote[]> {
    const notes = await this.prisma.clinicalNote.findMany({
      where: { medicalRecordId },
      include: noteInclude,
      orderBy: { createdAt: "asc" },
    });
    return notes.map(mapNote);
  }
}
