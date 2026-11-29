import type { ExamPriority, ExamStatus, ExamType } from "../../domain/entities/exam-request.entity";

export interface UpdateExamRequestDto {
  type?: ExamType | undefined;
  description?: string | undefined;
  priority?: ExamPriority | undefined;
  status?: ExamStatus | undefined;
  scheduledAt?: string | null | undefined;
  resultNote?: string | null | undefined;
  resultLink?: string | null | undefined;
}

export interface MarkExamResultDto {
  resultNote?: string | null | undefined;
  resultLink?: string | null | undefined;
}
