import { AssignBedUseCase } from "../../../src/application/use-cases/assign-bed.use-case";
import { CreateExamRequestUseCase } from "../../../src/application/use-cases/create-exam-request.use-case";
import { MarkExamResultUseCase } from "../../../src/application/use-cases/mark-exam-result.use-case";
import { UpdatePatientStatusUseCase } from "../../../src/application/use-cases/update-patient-status.use-case";
import { PatientCareSyncService } from "../../../src/application/services/patient-care-sync.service";
import { InMemoryBedRepository } from "../../support/in-memory-bed.repository";
import { InMemoryExamRequestRepository } from "../../support/in-memory-exam-request.repository";
import { InMemoryPatientRepository } from "../../support/in-memory-patient.repository";
import { InMemoryReservationRepository } from "../../support/in-memory-reservation.repository";
import { InMemoryUnitRepository } from "../../support/in-memory-unit.repository";

const actorId = "actor-1";

async function seedPatient(patients: InMemoryPatientRepository, status: "WAITING" | "IN_PROGRESS" | "WAITING_RESULT" | "READY_FOR_DISCHARGE" = "WAITING") {
  const patient = await patients.create({
    recordNumber: `SYNC-${Math.random().toString(36).slice(2, 8)}`,
    firstName: "Care",
    lastName: "Sync",
    dateOfBirth: new Date("1990-01-01"),
    sex: "UNKNOWN",
    phone: `+216${Math.floor(Math.random() * 1e8)}`,
    address: null,
    arrivalReason: "Urgence",
    urgencyLevel: 2,
    status: "WAITING",
    internalNotes: null,
  });
  if (status === "WAITING") return patient;
  return patients.updateStatus(patient.id, "WAITING", status === "READY_FOR_DISCHARGE" ? "IN_PROGRESS" : status === "WAITING_RESULT" ? "IN_PROGRESS" : status, actorId)
    .then(async (current) => {
      if (status === "WAITING_RESULT" || status === "READY_FOR_DISCHARGE") {
        current = await patients.updateStatus(current.id, current.status, "WAITING_RESULT", actorId);
      }
      if (status === "READY_FOR_DISCHARGE") {
        current = await patients.updateStatus(current.id, "WAITING_RESULT", "READY_FOR_DISCHARGE", actorId);
      }
      return current;
    });
}

describe("patient care sync automation", () => {
  it("assigns a bed and promotes WAITING to IN_PROGRESS", async () => {
    const patients = new InMemoryPatientRepository();
    const units = new InMemoryUnitRepository();
    const beds = new InMemoryBedRepository(units.records);
    const careSync = new PatientCareSyncService(patients, beds);
    const patient = await seedPatient(patients, "WAITING");
    const unit = await units.create({ name: "Urgence", kind: "EMERGENCY" });
    const bed = await beds.create({ unitId: unit.id, code: "U-1", type: "STANDARD", status: "FREE" });

    await new AssignBedUseCase(beds, patients, careSync).execute(bed.id, patient.id, actorId);

    expect((await patients.findById(patient.id))?.status).toBe("IN_PROGRESS");
    expect((await beds.findById(bed.id))?.status).toBe("OCCUPIED");
  });

  it("moves patient to WAITING_RESULT when an exam is created, then READY_FOR_DISCHARGE when results are in", async () => {
    const patients = new InMemoryPatientRepository();
    const exams = new InMemoryExamRequestRepository();
    const careSync = new PatientCareSyncService(patients, undefined, exams);
    const patient = await seedPatient(patients, "IN_PROGRESS");

    const exam = await new CreateExamRequestUseCase(exams, patients, () => new Date(), careSync).execute(
      { patientId: patient.id, type: "BIOLOGY", description: "NFS" },
      actorId,
    );
    expect((await patients.findById(patient.id))?.status).toBe("WAITING_RESULT");

    await new MarkExamResultUseCase(exams, careSync).execute(exam.id, { resultNote: "Normal" }, actorId);
    expect((await patients.findById(patient.id))?.status).toBe("READY_FOR_DISCHARGE");
  });

  it("blocks READY_FOR_DISCHARGE while exams are pending", async () => {
    const patients = new InMemoryPatientRepository();
    const exams = new InMemoryExamRequestRepository();
    const careSync = new PatientCareSyncService(patients, undefined, exams);
    const patient = await seedPatient(patients, "WAITING_RESULT");
    await exams.create({
      patientId: patient.id,
      type: "CT",
      description: "Scanner",
      requestedAt: new Date(),
      priority: "ROUTINE",
      status: "REQUESTED",
      resultNote: null,
      resultLink: null,
      scheduledAt: null,
      createdById: actorId,
    });

    await expect(
      new UpdatePatientStatusUseCase(patients, careSync).execute(patient.id, "READY_FOR_DISCHARGE", actorId),
    ).rejects.toMatchObject({ code: "PENDING_EXAMS_BLOCK_DISCHARGE" });
  });

  it("releases the bed and completes reservations on DISCHARGED", async () => {
    const patients = new InMemoryPatientRepository();
    const units = new InMemoryUnitRepository();
    const beds = new InMemoryBedRepository(units.records);
    const reservations = new InMemoryReservationRepository();
    const careSync = new PatientCareSyncService(patients, beds, undefined, reservations);
    const patient = await seedPatient(patients, "READY_FOR_DISCHARGE");
    const unit = await units.create({ name: "Urgence 2", kind: "EMERGENCY" });
    const bed = await beds.create({ unitId: unit.id, code: "U-2", type: "STANDARD", status: "FREE" });
    await beds.assignPatient(bed.id, patient.id, actorId);

    const confirmed = await reservations.create(
      {
        patientId: patient.id,
        serviceType: "CONSULTATION",
        service: "Consultation",
        practitioner: null,
        examination: null,
        roomId: null,
        scheduledAt: new Date("2030-01-20T10:00:00.000Z"),
        durationMinutes: 30,
        status: "CONFIRMED",
      },
      actorId,
    );
    const pending = await reservations.create(
      {
        patientId: patient.id,
        serviceType: "LAB",
        service: "Labo",
        practitioner: null,
        examination: null,
        roomId: null,
        scheduledAt: new Date("2030-01-21T10:00:00.000Z"),
        durationMinutes: 30,
        status: "PENDING",
      },
      actorId,
    );

    await new UpdatePatientStatusUseCase(patients, careSync).execute(patient.id, "DISCHARGED", actorId);

    expect((await patients.findById(patient.id))?.status).toBe("DISCHARGED");
    expect((await beds.findById(bed.id))?.currentPatientId).toBeNull();
    expect((await reservations.findById(confirmed.id))?.status).toBe("COMPLETED");
    expect((await reservations.findById(pending.id))?.status).toBe("CANCELLED");
  });
});
