import type { PatientStatus } from "../../domain/entities/patient.entity";
import { ConflictError } from "../../domain/errors/conflict-error";
import type { BedRepository } from "../../domain/repositories/bed.repository";
import type { ExamRequestRepository } from "../../domain/repositories/exam-request.repository";
import type { IcuStayRepository } from "../../domain/repositories/icu-stay.repository";
import type { PatientRepository } from "../../domain/repositories/patient.repository";
import type { ReservationRepository } from "../../domain/repositories/reservation.repository";
import { canTransitionPatientStatus } from "../../domain/value-objects/patient-status.vo";

const PENDING_EXAM_STATUSES = new Set(["REQUESTED", "SCHEDULED", "IN_PROGRESS"]);
const TERMINAL_CARE_STATUSES = new Set<PatientStatus>(["DISCHARGED", "CANCELLED", "TRANSFERRED"]);

export class PatientCareSyncService {
  constructor(
    private readonly patients: PatientRepository,
    private readonly beds?: BedRepository,
    private readonly exams?: ExamRequestRepository,
    private readonly reservations?: ReservationRepository,
    private readonly icuStays?: IcuStayRepository,
  ) {}

  async hasPendingExams(patientId: string): Promise<boolean> {
    if (!this.exams) return false;
    const items = await this.exams.listByPatient(patientId);
    return items.some((exam) => PENDING_EXAM_STATUSES.has(exam.status));
  }

  async assertCanBecomeReadyForDischarge(patientId: string): Promise<void> {
    if (await this.hasPendingExams(patientId)) {
      throw new ConflictError(
        "Des examens sont encore en attente. Impossible de passer en prêt à sortir.",
        "PENDING_EXAMS_BLOCK_DISCHARGE",
      );
    }
  }

  async moveToWaitingResultIfNeeded(patientId: string, actorUserId: string): Promise<void> {
    const patient = await this.patients.findById(patientId);
    if (!patient) return;
    if (patient.status !== "IN_PROGRESS" && patient.status !== "IN_EXAMINATION") return;
    if (!canTransitionPatientStatus(patient.status, "WAITING_RESULT")) return;
    await this.patients.updateStatus(patientId, patient.status, "WAITING_RESULT", actorUserId);
  }

  async moveToReadyForDischargeIfExamsClosed(patientId: string, actorUserId: string): Promise<void> {
    const patient = await this.patients.findById(patientId);
    if (!patient || patient.status !== "WAITING_RESULT") return;
    if (await this.hasPendingExams(patientId)) return;
    if (!canTransitionPatientStatus("WAITING_RESULT", "READY_FOR_DISCHARGE")) return;
    await this.patients.updateStatus(patientId, "WAITING_RESULT", "READY_FOR_DISCHARGE", actorUserId);
  }

  async promoteWaitingPatient(patientId: string, actorUserId: string): Promise<void> {
    const patient = await this.patients.findById(patientId);
    if (!patient || patient.status !== "WAITING") return;
    if (!canTransitionPatientStatus("WAITING", "IN_PROGRESS")) return;
    await this.patients.updateStatus(patientId, "WAITING", "IN_PROGRESS", actorUserId);
  }

  async finalizeCareIfTerminal(patientId: string, nextStatus: PatientStatus, actorUserId: string): Promise<void> {
    if (!TERMINAL_CARE_STATUSES.has(nextStatus)) return;

    const activeIcu = await this.icuStays?.findActiveByPatientId(patientId);
    if (activeIcu) {
      await this.icuStays!.discharge(activeIcu.id, actorUserId);
    }

    const bed = await this.beds?.findByPatientId(patientId);
    if (bed && bed.status === "OCCUPIED" && bed.currentPatientId === patientId) {
      await this.beds!.releasePatient(bed.id, actorUserId);
    }

    if (nextStatus === "DISCHARGED" && this.reservations) {
      const reservations = await this.reservations.listByPatient(patientId);
      for (const reservation of reservations) {
        if (reservation.status === "CONFIRMED" || reservation.status === "IN_PROGRESS") {
          await this.reservations.updateStatus(reservation.id, "COMPLETED", actorUserId);
        } else if (reservation.status === "PENDING" || reservation.status === "POSTPONED") {
          await this.reservations.updateStatus(reservation.id, "CANCELLED", actorUserId, "Patient sorti");
        }
      }
    }
  }
}
