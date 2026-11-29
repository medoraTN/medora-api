import { ValidationError } from "../../domain/errors/domain-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";

export class AddExamResultCommentUseCase {
  constructor(private readonly exams: ExamRequestRepository) {}

  async execute(examId: string, content: string, authorUserId: string) {
    const trimmed = content.trim();
    if (!trimmed) {
      throw new ValidationError("Le commentaire est requis.", [
        { field: "content", message: "Le commentaire ne peut pas être vide." },
      ]);
    }
    const exam = await this.exams.findById(examId);
    if (!exam) throw new NotFoundError("Demande d’examen");
    return this.exams.addComment({
      examRequestId: examId,
      content: trimmed,
      authorId: authorUserId,
    });
  }
}
