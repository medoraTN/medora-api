import { randomUUID } from "node:crypto";
import { CancelExamRequestUseCase } from "../../../src/application/use-cases/cancel-exam-request.use-case";
import { CreateExamRequestUseCase } from "../../../src/application/use-cases/create-exam-request.use-case";
import { ListExamRequestsUseCase } from "../../../src/application/use-cases/list-exam-requests.use-case";
import { MarkExamResultUseCase } from "../../../src/application/use-cases/mark-exam-result.use-case";
import { UpdateExamRequestUseCase } from "../../../src/application/use-cases/update-exam-request.use-case";
import { InMemoryExamRequestRepository } from "../../support/in-memory-exam-request.repository";
import { InMemoryPatientRepository } from "../../support/in-memory-patient.repository";

const now = new Date("2030-01-15T10:00:00.000Z");
const actorUserId = "actor-user-1";

function createPatientInput() {
  return {
    recordNumber: `EXAM-${randomUUID()}`,
    firstName: "Alex",
    lastName: "Exam",
    dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
    sex: "UNKNOWN" as const,
    phone: `+1555${Math.floor(Math.random() * 1e9)}`,
    address: null,
    arrivalReason: "Test",
    urgencyLevel: 2,
    status: "WAITING" as const,
    internalNotes: null,
  };
}

describe("exam request use cases", () => {
  let patients: InMemoryPatientRepository;
  let exams: InMemoryExamRequestRepository;

  beforeEach(() => {
    patients = new InMemoryPatientRepository();
    exams = new InMemoryExamRequestRepository();
  });

  it("creates a REQUESTED exam and SCHEDULED when a schedule is provided", async () => {
    const patient = await patients.create(createPatientInput());
    const create = new CreateExamRequestUseCase(exams, patients, () => now);

    const requested = await create.execute(
      {
        patientId: patient.id,
        type: "BIOLOGY",
        description: "NFS",
        priority: "URGENT",
      },
      actorUserId,
    );
    expect(requested).toMatchObject({
      status: "REQUESTED",
      priority: "URGENT",
      type: "BIOLOGY",
      createdById: actorUserId,
      scheduledAt: null,
    });

    const scheduled = await create.execute(
      {
        patientId: patient.id,
        type: "MRI",
        description: "IRM cérébrale",
        scheduledAt: "2030-01-16T09:00:00.000Z",
      },
      actorUserId,
    );
    expect(scheduled).toMatchObject({ status: "SCHEDULED", type: "MRI" });
    expect(scheduled.scheduledAt?.toISOString()).toBe("2030-01-16T09:00:00.000Z");
  });

  it("rejects an unknown patient", async () => {
    const create = new CreateExamRequestUseCase(exams, patients, () => now);
    await expect(
      create.execute(
        { patientId: "missing", type: "OTHER", description: "Test" },
        actorUserId,
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("updates fields, enforces transitions, and marks results", async () => {
    const patient = await patients.create(createPatientInput());
    const created = await new CreateExamRequestUseCase(exams, patients, () => now).execute(
      { patientId: patient.id, type: "RADIOLOGY", description: "Radio thorax" },
      actorUserId,
    );
    const update = new UpdateExamRequestUseCase(exams);
    const inProgress = await update.execute(created.id, { status: "IN_PROGRESS" });
    expect(inProgress.status).toBe("IN_PROGRESS");

    await expect(update.execute(created.id, { status: "REQUESTED" })).rejects.toMatchObject({
      code: "INVALID_EXAM_TRANSITION",
    });

    const mark = new MarkExamResultUseCase(exams);
    await expect(mark.execute(created.id, {})).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const withResult = await mark.execute(created.id, {
      resultNote: "Rien à signaler",
      resultLink: "https://files.example/result-1.pdf",
    });
    expect(withResult).toMatchObject({
      status: "RESULT_AVAILABLE",
      resultNote: "Rien à signaler",
    });

    await expect(update.execute(created.id, { description: "Changed" })).rejects.toMatchObject({
      code: "INVALID_EXAM_TRANSITION",
    });
  });

  it("cancels idempotently and lists today/pending/available buckets", async () => {
    const patient = await patients.create(createPatientInput());
    const create = new CreateExamRequestUseCase(exams, patients, () => now);
    const pending = await create.execute(
      { patientId: patient.id, type: "CT", description: "Scanner" },
      actorUserId,
    );
    const available = await create.execute(
      { patientId: patient.id, type: "ULTRASOUND", description: "Écho" },
      actorUserId,
    );
    await new MarkExamResultUseCase(exams).execute(available.id, { resultNote: "OK" });

    const cancel = new CancelExamRequestUseCase(exams);
    expect((await cancel.execute(pending.id)).status).toBe("CANCELLED");
    expect((await cancel.execute(pending.id)).status).toBe("CANCELLED");
    await expect(cancel.execute(available.id)).rejects.toMatchObject({
      code: "INVALID_EXAM_TRANSITION",
    });

    const list = new ListExamRequestsUseCase(exams);
    expect(await list.execute({ bucket: "available" })).toEqual([
      expect.objectContaining({ id: available.id }),
    ]);
    expect(await list.execute({ bucket: "pending" })).toEqual([]);
    expect(await list.execute({ bucket: "today", date: "2030-01-15" })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: pending.id }),
        expect.objectContaining({ id: available.id }),
      ]),
    );
  });
});
