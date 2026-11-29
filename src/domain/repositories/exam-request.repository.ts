import type {
  ExamPriority,
  ExamRequest,
  ExamRequestDetail,
  ExamResultComment,
  ExamStatus,
  ExamType,
} from "../entities/exam-request.entity";

export type CreateExamRequestRecord = Omit<ExamRequest, "id" | "createdAt" | "updatedAt">;

export type UpdateExamRequestRecord = Partial<
  Pick<
    ExamRequest,
    "type" | "description" | "priority" | "status" | "scheduledAt" | "resultNote" | "resultLink"
  >
>;

export type CreateExamResultCommentRecord = {
  examRequestId: string;
  content: string;
  authorId: string;
};

export type ExamListBucket = "today" | "pending" | "available";

export interface ExamRequestListQuery {
  date?: string | undefined;
  status?: ExamStatus | undefined;
  patientId?: string | undefined;
  type?: ExamType | undefined;
  priority?: ExamPriority | undefined;
  bucket?: ExamListBucket | undefined;
}

export interface ExamRequestRepository {
  create(exam: CreateExamRequestRecord): Promise<ExamRequest>;
  findById(id: string): Promise<ExamRequest | null>;
  findDetailById(id: string): Promise<ExamRequestDetail | null>;
  list(query?: ExamRequestListQuery): Promise<ExamRequest[]>;
  listByPatient(patientId: string): Promise<ExamRequest[]>;
  update(id: string, data: UpdateExamRequestRecord): Promise<ExamRequest>;
  addComment(comment: CreateExamResultCommentRecord): Promise<ExamResultComment>;
}
