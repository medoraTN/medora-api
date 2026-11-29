import { InvalidExamStatusTransitionError } from "../../domain/errors/invalid-exam-status-transition-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import { canTransitionExamStatus } from "../../domain/value-objects/exam-status.vo";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";
import type { PatientCareSyncService } from "../services/patient-care-sync.service";

export class CancelExamRequestUseCase {
  constructor(
    private readonly exams: ExamRequestRepository,
    private readonly careSync?: PatientCareSyncService,
  ) {}

  async execute(id: string, actorUserId?: string) {
    const exam = await this.exams.findById(id);
    if (!exam) throw new NotFoundError("Demande d’examen");
    if (exam.status === "CANCELLED") return exam;
    if (!canTransitionExamStatus(exam.status, "CANCELLED")) {
      throw new InvalidExamStatusTransitionError(exam.status, "CANCELLED");
    }
    const updated = await this.exams.update(id, { status: "CANCELLED" });

    if (this.careSync && actorUserId) {
      await this.careSync.moveToReadyForDischargeIfExamsClosed(exam.patientId, actorUserId);
    }

    return updated;
  }
}
