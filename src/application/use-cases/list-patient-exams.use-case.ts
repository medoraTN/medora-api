import { NotFoundError } from "../../domain/errors/not-found-error";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";

export class ListPatientExamsUseCase {
  constructor(
    private readonly exams: ExamRequestRepository,
    private readonly patients: PatientRepository,
  ) {}

  async execute(patientId: string) {
    if (!(await this.patients.findById(patientId))) throw new NotFoundError("Patient");
    return this.exams.listByPatient(patientId);
  }
}
