import { randomUUID } from "node:crypto";
import type {
  ExamRequest,
  ExamRequestDetail,
  ExamResultComment,
} from "../../src/domain/entities/exam-request.entity";
import { NotFoundError } from "../../src/domain/errors/not-found-error";
import type {
  CreateExamRequestRecord,
  CreateExamResultCommentRecord,
  ExamRequestListQuery,
  ExamRequestRepository,
  UpdateExamRequestRecord,
} from "../../src/domain/repositories/exam-request.repository";

function utcDayBounds(date: string): { start: number; end: number } {
  const start = new Date(`${date}T00:00:00.000Z`).getTime();
  return { start, end: start + 24 * 60 * 60 * 1000 };
}

function fallsOnDay(value: Date | null, start: number, end: number): boolean {
  if (!value) return false;
  const time = value.getTime();
  return time >= start && time < end;
}

export class InMemoryExamRequestRepository implements ExamRequestRepository {
  private readonly records = new Map<string, ExamRequest>();
  private readonly comments = new Map<string, ExamResultComment[]>();
  private authors = new Map<string, { id: string; firstName: string; lastName: string }>();

  registerAuthor(author: { id: string; firstName: string; lastName: string }): void {
    this.authors.set(author.id, author);
  }

  async create(input: CreateExamRequestRecord): Promise<ExamRequest> {
    const now = new Date();
    const exam: ExamRequest = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
    this.records.set(exam.id, exam);
    this.comments.set(exam.id, []);
    return exam;
  }

  async findById(id: string): Promise<ExamRequest | null> {
    return this.records.get(id) ?? null;
  }

  async findDetailById(id: string): Promise<ExamRequestDetail | null> {
    const exam = this.records.get(id);
    if (!exam) return null;
    return { ...exam, comments: [...(this.comments.get(id) ?? [])] };
  }

  async listByPatient(patientId: string): Promise<ExamRequest[]> {
    return [...this.records.values()]
      .filter((exam) => exam.patientId === patientId)
      .sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime() || a.id.localeCompare(b.id));
  }

  async list(query: ExamRequestListQuery = {}): Promise<ExamRequest[]> {
    const day = query.date ? utcDayBounds(query.date) : undefined;
    const today = query.bucket === "today"
      ? utcDayBounds(query.date ?? new Date().toISOString().slice(0, 10))
      : undefined;
    const window = today ?? day;

    return [...this.records.values()]
      .filter((exam) => !query.patientId || exam.patientId === query.patientId)
      .filter((exam) => !query.type || exam.type === query.type)
      .filter((exam) => !query.priority || exam.priority === query.priority)
      .filter((exam) => {
        if (query.status) return exam.status === query.status;
        if (query.bucket === "pending") {
          return exam.status === "REQUESTED" || exam.status === "SCHEDULED" || exam.status === "IN_PROGRESS";
        }
        if (query.bucket === "available") return exam.status === "RESULT_AVAILABLE";
        return true;
      })
      .filter((exam) => {
        if (!window) return true;
        return fallsOnDay(exam.requestedAt, window.start, window.end)
          || fallsOnDay(exam.scheduledAt, window.start, window.end);
      })
      .sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime() || a.id.localeCompare(b.id));
  }

  async update(id: string, data: UpdateExamRequestRecord): Promise<ExamRequest> {
    const current = this.records.get(id);
    if (!current) throw new NotFoundError("Demande d’examen");
    const updated = { ...current, ...data, updatedAt: new Date() };
    this.records.set(id, updated);
    return updated;
  }

  async addComment(input: CreateExamResultCommentRecord): Promise<ExamResultComment> {
    if (!this.records.has(input.examRequestId)) throw new NotFoundError("Demande d’examen");
    const author = this.authors.get(input.authorId) ?? {
      id: input.authorId,
      firstName: "Auteur",
      lastName: "Inconnu",
    };
    const comment: ExamResultComment = {
      id: randomUUID(),
      examRequestId: input.examRequestId,
      content: input.content,
      authorId: input.authorId,
      author,
      createdAt: new Date(),
    };
    const list = this.comments.get(input.examRequestId) ?? [];
    list.push(comment);
    this.comments.set(input.examRequestId, list);
    return comment;
  }
}
