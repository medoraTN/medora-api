import type { ExamPriority, ExamType } from "../../domain/entities/exam-request.entity";

export interface CreateExamRequestDto {
  patientId: string;
  type: ExamType;
  description: string;
  priority?: ExamPriority | undefined;
  requestedAt?: string | undefined;
  scheduledAt?: string | null | undefined;
}
