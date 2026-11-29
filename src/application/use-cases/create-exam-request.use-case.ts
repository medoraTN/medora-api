import { ValidationError } from "../../domain/errors/domain-error";
import { NotFoundError } from "../../domain/errors/not-found-error";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type { CreateExamRequestDto } from "../dto/create-exam-request.dto";
import type { PatientCareSyncService } from "../services/patient-care-sync.service";

export class CreateExamRequestUseCase {
  constructor(
    private readonly exams: ExamRequestRepository,
    private readonly patients: PatientRepository,
    private readonly now: () => Date = () => new Date(),
    private readonly careSync?: PatientCareSyncService,
  ) {}

  async execute(input: CreateExamRequestDto, actorUserId: string) {
    if (!(await this.patients.findById(input.patientId))) throw new NotFoundError("Patient");

    const requestedAt = input.requestedAt ? new Date(input.requestedAt) : this.now();
    if (Number.isNaN(requestedAt.getTime())) {
      throw new ValidationError("La date de demande est invalide.", [
        { field: "requestedAt", message: "Date invalide." },
      ]);
    }

    let scheduledAt: Date | null = null;
    if (input.scheduledAt) {
      scheduledAt = new Date(input.scheduledAt);
      if (Number.isNaN(scheduledAt.getTime())) {
        throw new ValidationError("La date de programmation est invalide.", [
          { field: "scheduledAt", message: "Date invalide." },
        ]);
      }
    }

    const exam = await this.exams.create({
      patientId: input.patientId,
      type: input.type,
      description: input.description.trim(),
      requestedAt,
      priority: input.priority ?? "ROUTINE",
      status: scheduledAt ? "SCHEDULED" : "REQUESTED",
      resultNote: null,
      resultLink: null,
      scheduledAt,
      createdById: actorUserId,
    });

    if (this.careSync) {
      await this.careSync.moveToWaitingResultIfNeeded(input.patientId, actorUserId);
    }

    return exam;
  }
}
