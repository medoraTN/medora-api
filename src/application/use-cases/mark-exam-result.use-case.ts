import { InvalidExamStatusTransitionError } from "../../domain/errors/invalid-exam-status-transition-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import { ValidationError } from "../../domain/errors/domain-error";
import { canTransitionExamStatus } from "../../domain/value-objects/exam-status.vo";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";
import type { MarkExamResultDto } from "../dto/update-exam-request.dto";
import type { PatientCareSyncService } from "../services/patient-care-sync.service";

export class MarkExamResultUseCase {
  constructor(
    private readonly exams: ExamRequestRepository,
    private readonly careSync?: PatientCareSyncService,
  ) {}

  async execute(id: string, input: MarkExamResultDto = {}, actorUserId?: string) {
    const exam = await this.exams.findById(id);
    if (!exam) throw new NotFoundError("Demande d’examen");
    if (exam.status !== "RESULT_AVAILABLE" && !canTransitionExamStatus(exam.status, "RESULT_AVAILABLE")) {
      throw new InvalidExamStatusTransitionError(exam.status, "RESULT_AVAILABLE");
    }

    const resultNote = input.resultNote === undefined
      ? exam.resultNote
      : input.resultNote?.trim()
        ? input.resultNote.trim()
        : null;
    const resultLink = input.resultLink === undefined
      ? exam.resultLink
      : input.resultLink?.trim()
        ? input.resultLink.trim()
        : null;

    if (!resultNote && !resultLink) {
      throw new ValidationError("Un résultat doit inclure une note ou un lien/fichier.", [
        { field: "resultNote", message: "Note ou lien requis." },
        { field: "resultLink", message: "Note ou lien requis." },
      ]);
    }

    const updated = await this.exams.update(id, {
      status: "RESULT_AVAILABLE",
      resultNote,
      resultLink,
    });

    if (this.careSync && actorUserId) {
      await this.careSync.moveToReadyForDischargeIfExamsClosed(exam.patientId, actorUserId);
    }

    return updated;
  }
}
