import { Prisma, type PrismaClient } from "@prisma/client";
import { NotFoundError } from "../../../domain/errors/not-found-error";
import type {
  ExamRequest,
  ExamRequestDetail,
  ExamResultComment,
} from "../../../domain/entities/exam-request.entity";
import type {
  CreateExamRequestRecord,
  CreateExamResultCommentRecord,
  ExamRequestListQuery,
  ExamRequestRepository,
  UpdateExamRequestRecord,
} from "../../../domain/repositories/exam-request.repository";

function utcDayRange(date: string): { gte: Date; lt: Date } {
  const gte = new Date(`${date}T00:00:00.000Z`);
  return { gte, lt: new Date(gte.getTime() + 24 * 60 * 60 * 1000) };
}

function todayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

const commentInclude = {
  author: { select: { id: true, firstName: true, lastName: true } },
} as const;

function mapComment(comment: {
  id: string;
  examRequestId: string;
  content: string;
  authorId: string;
  createdAt: Date;
  author: { id: string; firstName: string; lastName: string };
}): ExamResultComment {
  return {
    id: comment.id,
    examRequestId: comment.examRequestId,
    content: comment.content,
    authorId: comment.authorId,
    author: comment.author,
    createdAt: comment.createdAt,
  };
}

export class PrismaExamRequestRepository implements ExamRequestRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(exam: CreateExamRequestRecord): Promise<ExamRequest> {
    try {
      return await this.prisma.examRequest.create({ data: exam });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new NotFoundError("Patient");
      }
      throw error;
    }
  }

  findById(id: string): Promise<ExamRequest | null> {
    return this.prisma.examRequest.findUnique({ where: { id } });
  }

  async findDetailById(id: string): Promise<ExamRequestDetail | null> {
    const exam = await this.prisma.examRequest.findUnique({
      where: { id },
      include: {
        comments: { include: commentInclude, orderBy: { createdAt: "asc" } },
      },
    });
    if (!exam) return null;
    const { comments, ...rest } = exam;
    return { ...rest, comments: comments.map(mapComment) };
  }

  listByPatient(patientId: string): Promise<ExamRequest[]> {
    return this.prisma.examRequest.findMany({
      where: { patientId },
      orderBy: [{ requestedAt: "desc" }, { id: "asc" }],
    });
  }

  list(query: ExamRequestListQuery = {}): Promise<ExamRequest[]> {
    const day = query.date ? utcDayRange(query.date) : undefined;
    const today = query.bucket === "today" ? utcDayRange(query.date ?? todayUtcDate()) : undefined;

    return this.prisma.examRequest.findMany({
      where: {
        ...(query.patientId ? { patientId: query.patientId } : {}),
        ...(query.type ? { type: query.type } : {}),
        ...(query.priority ? { priority: query.priority } : {}),
        ...(query.status
          ? { status: query.status }
          : query.bucket === "pending"
            ? { status: { in: ["REQUESTED", "SCHEDULED", "IN_PROGRESS"] } }
            : query.bucket === "available"
              ? { status: "RESULT_AVAILABLE" }
              : {}),
        ...(today
          ? {
              OR: [
                { requestedAt: { gte: today.gte, lt: today.lt } },
                { scheduledAt: { gte: today.gte, lt: today.lt } },
              ],
            }
          : day
            ? {
                OR: [
                  { requestedAt: { gte: day.gte, lt: day.lt } },
                  { scheduledAt: { gte: day.gte, lt: day.lt } },
                ],
              }
            : {}),
      },
      orderBy: [{ requestedAt: "desc" }, { id: "asc" }],
    });
  }

  async update(id: string, data: UpdateExamRequestRecord): Promise<ExamRequest> {
    try {
      return await this.prisma.examRequest.update({ where: { id }, data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new NotFoundError("Demande d’examen");
      }
      throw error;
    }
  }

  async addComment(input: CreateExamResultCommentRecord): Promise<ExamResultComment> {
    try {
      const created = await this.prisma.examResultComment.create({
        data: input,
        include: commentInclude,
      });
      return mapComment(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new NotFoundError("Demande d’examen");
      }
      throw error;
    }
  }
}
