import { NotFoundError } from "../../domain/errors/not-found-error";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";

export class GetExamRequestUseCase {
  constructor(private readonly exams: ExamRequestRepository) {}

  async execute(id: string) {
    const exam = await this.exams.findDetailById(id);
    if (!exam) throw new NotFoundError("Demande d’examen");
    return exam;
  }
}
