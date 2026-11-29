import type {
  ExamRequestListQuery,
  ExamRequestRepository,
} from "../../domain/repositories/exam-request.repository";

export class ListExamRequestsUseCase {
  constructor(private readonly exams: ExamRequestRepository) {}

  execute(query: ExamRequestListQuery = {}) {
    return this.exams.list(query);
  }
}
