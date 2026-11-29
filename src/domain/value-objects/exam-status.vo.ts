import type { ExamStatus } from "../entities/exam-request.entity";

const ALLOWED_TRANSITIONS: Record<ExamStatus, readonly ExamStatus[]> = {
  REQUESTED: ["SCHEDULED", "IN_PROGRESS", "RESULT_AVAILABLE", "CANCELLED"],
  SCHEDULED: ["IN_PROGRESS", "RESULT_AVAILABLE", "CANCELLED"],
  IN_PROGRESS: ["RESULT_AVAILABLE", "CANCELLED"],
  RESULT_AVAILABLE: [],
  CANCELLED: [],
};

export function canTransitionExamStatus(from: ExamStatus, to: ExamStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isTerminalExamStatus(status: ExamStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}
