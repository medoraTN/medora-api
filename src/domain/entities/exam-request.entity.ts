export const EXAM_TYPES = ["BIOLOGY", "RADIOLOGY", "ULTRASOUND", "CT", "MRI", "OTHER"] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

export const EXAM_PRIORITIES = ["ROUTINE", "URGENT", "STAT"] as const;
export type ExamPriority = (typeof EXAM_PRIORITIES)[number];

export const EXAM_STATUSES = [
  "REQUESTED",
  "SCHEDULED",
  "IN_PROGRESS",
  "RESULT_AVAILABLE",
  "CANCELLED",
] as const;
export type ExamStatus = (typeof EXAM_STATUSES)[number];

export interface ExamResultCommentAuthor {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ExamResultComment {
  id: string;
  examRequestId: string;
  content: string;
  authorId: string;
  author: ExamResultCommentAuthor;
  createdAt: Date;
}

export interface ExamRequest {
  id: string;
  patientId: string;
  type: ExamType;
  description: string;
  requestedAt: Date;
  priority: ExamPriority;
  status: ExamStatus;
  resultNote: string | null;
  resultLink: string | null;
  scheduledAt: Date | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExamRequestDetail extends ExamRequest {
  comments: ExamResultComment[];
}
