import { InvalidExamStatusTransitionError } from "../../domain/errors/invalid-exam-status-transition-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import { ValidationError } from "../../domain/errors/domain-error";
import {
  canTransitionExamStatus,
  isTerminalExamStatus,
} from "../../domain/value-objects/exam-status.vo";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";
import type { UpdateExamRequestDto } from "../dto/update-exam-request.dto";

export class UpdateExamRequestUseCase {
  constructor(private readonly exams: ExamRequestRepository) {}

  async execute(id: string, input: UpdateExamRequestDto) {
    const exam = await this.exams.findById(id);
    if (!exam) throw new NotFoundError("Demande d’examen");
    if (isTerminalExamStatus(exam.status)) {
      throw new InvalidExamStatusTransitionError(
        exam.status,
        input.status ?? exam.status,
      );
    }
    if (input.status && input.status !== exam.status && !canTransitionExamStatus(exam.status, input.status)) {
      throw new InvalidExamStatusTransitionError(exam.status, input.status);
    }

    let scheduledAt = input.scheduledAt === undefined ? undefined : input.scheduledAt === null ? null : new Date(input.scheduledAt);
    if (scheduledAt instanceof Date && Number.isNaN(scheduledAt.getTime())) {
      throw new ValidationError("La date de programmation est invalide.", [
        { field: "scheduledAt", message: "Date invalide." },
      ]);
    }

    return this.exams.update(id, {
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(scheduledAt !== undefined ? { scheduledAt } : {}),
      ...(input.resultNote !== undefined
        ? { resultNote: input.resultNote?.trim() ? input.resultNote.trim() : null }
        : {}),
      ...(input.resultLink !== undefined
        ? { resultLink: input.resultLink?.trim() ? input.resultLink.trim() : null }
        : {}),
    });
  }
}
