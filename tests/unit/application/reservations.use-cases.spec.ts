import { randomUUID } from "node:crypto";
import { CancelReservationUseCase } from "../../../src/application/use-cases/cancel-reservation.use-case";
import { CreateReservationUseCase } from "../../../src/application/use-cases/create-reservation.use-case";
import { ListReservationRemindersUseCase } from "../../../src/application/use-cases/list-reservation-reminders.use-case";
import { ListReservationSlotsUseCase } from "../../../src/application/use-cases/list-reservation-slots.use-case";
import { RescheduleReservationUseCase } from "../../../src/application/use-cases/reschedule-reservation.use-case";
import { UpdateReservationUseCase } from "../../../src/application/use-cases/update-reservation.use-case";
import { InMemoryPatientRepository } from "../../support/in-memory-patient.repository";
import { InMemoryReservationRepository } from "../../support/in-memory-reservation.repository";

const actorId = "actor-res";
const now = new Date("2030-01-01T10:00:00.000Z");
const future = new Date("2030-01-02T10:00:00.000Z");
const later = new Date("2030-01-02T11:00:00.000Z");

function createPatientInput() {
  return {
    recordNumber: `RES-${randomUUID()}`,
    firstName: "Jamie",
    lastName: "Test",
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

describe("reservation use cases", () => {
  let patients: InMemoryPatientRepository;
  let reservations: InMemoryReservationRepository;

  beforeEach(() => {
    patients = new InMemoryPatientRepository();
    reservations = new InMemoryReservationRepository();
  });

  it("creates a PENDING reservation for an existing patient", async () => {
    const patient = await patients.create(createPatientInput());
    const useCase = new CreateReservationUseCase(reservations, patients, () => now);

    const created = await useCase.execute(
      {
        patientId: patient.id,
        serviceType: "IMAGING",
        service: "Imaging",
        scheduledAt: future,
        durationMinutes: 30,
      },
      actorId,
    );

    expect(created).toMatchObject({
      patientId: patient.id,
      serviceType: "IMAGING",
      service: "Imaging",
      status: "PENDING",
      durationMinutes: 30,
    });
    expect(await reservations.history(created.id)).toEqual([
      expect.objectContaining({ action: "CREATED", actorUserId: actorId }),
    ]);
  });

  it("rejects a past schedule, unknown patient, and overlapping créneau", async () => {
    const useCase = new CreateReservationUseCase(reservations, patients, () => now);
    await expect(
      useCase.execute(
        {
          patientId: "missing",
          serviceType: "IMAGING",
          scheduledAt: future,
          durationMinutes: 30,
        },
        actorId,
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const patient = await patients.create(createPatientInput());
    await expect(
      useCase.execute(
        {
          patientId: patient.id,
          serviceType: "IMAGING",
          scheduledAt: now,
          durationMinutes: 30,
        },
        actorId,
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await useCase.execute(
      {
        patientId: patient.id,
        serviceType: "IMAGING",
        scheduledAt: future,
        durationMinutes: 30,
      },
      actorId,
    );
    await expect(
      useCase.execute(
        {
          patientId: patient.id,
          serviceType: "IMAGING",
          scheduledAt: new Date(future.getTime() + 15 * 60_000),
          durationMinutes: 30,
        },
        actorId,
      ),
    ).rejects.toMatchObject({ code: "RESERVATION_SCHEDULE_CONFLICT" });
  });

  it("allows confirmation then completion and rejects terminal edits", async () => {
    const patient = await patients.create(createPatientInput());
    const created = await new CreateReservationUseCase(reservations, patients, () => now).execute(
      {
        patientId: patient.id,
        serviceType: "IMAGING",
        scheduledAt: future,
        durationMinutes: 30,
      },
      actorId,
    );
    const update = new UpdateReservationUseCase(reservations, () => now);
    await update.execute(created.id, { status: "CONFIRMED" }, actorId);
    const completed = await update.execute(created.id, { status: "COMPLETED" }, actorId);
    expect(completed.status).toBe("COMPLETED");
    await expect(
      update.execute(created.id, { service: "Changed" }, actorId),
    ).rejects.toMatchObject({
      code: "INVALID_RESERVATION_TRANSITION",
    });
  });

  it("reschedules to POSTPONED, lists free slots, and cancels with a reason", async () => {
    const patient = await patients.create(createPatientInput());
    const created = await new CreateReservationUseCase(reservations, patients, () => now).execute(
      {
        patientId: patient.id,
        serviceType: "CONSULTATION",
        scheduledAt: future,
        durationMinutes: 30,
      },
      actorId,
    );

    const rescheduled = await new RescheduleReservationUseCase(reservations, () => now).execute(
      created.id,
      { scheduledAt: later },
      actorId,
    );
    expect(rescheduled).toMatchObject({
      status: "POSTPONED",
      scheduledAt: later,
      previousScheduledAt: future,
    });

    const slots = await new ListReservationSlotsUseCase(reservations, () => now).execute({
      date: "2030-01-02",
      serviceType: "CONSULTATION",
      durationMinutes: 30,
    });
    expect(slots.some((slot) => slot.start.getTime() === later.getTime() && !slot.available)).toBe(
      true,
    );
    expect(slots.some((slot) => slot.available)).toBe(true);

    const cancel = new CancelReservationUseCase(reservations);
    const cancelled = await cancel.execute(created.id, actorId, "Patient absent");
    expect(cancelled).toMatchObject({ status: "CANCELLED", cancelReason: "Patient absent" });

    const completed = await new CreateReservationUseCase(reservations, patients, () => now).execute(
      {
        patientId: patient.id,
        serviceType: "LAB",
        scheduledAt: later,
        durationMinutes: 15,
      },
      actorId,
    );
    await reservations.update(completed.id, { status: "CONFIRMED" }, actorId);
    await reservations.update(completed.id, { status: "COMPLETED" }, actorId);
    await expect(cancel.execute(completed.id, actorId)).rejects.toMatchObject({
      code: "INVALID_RESERVATION_TRANSITION",
    });
  });

  it("lists reminders for today and the next 7 days without cancelled items", async () => {
    const patient = await patients.create(createPatientInput());
    const create = new CreateReservationUseCase(reservations, patients, () => now);
    const today = await create.execute(
      {
        patientId: patient.id,
        serviceType: "CONSULTATION",
        scheduledAt: new Date("2030-01-01T14:00:00.000Z"),
        durationMinutes: 30,
      },
      actorId,
    );
    const inWindow = await create.execute(
      {
        patientId: patient.id,
        serviceType: "LAB",
        scheduledAt: new Date("2030-01-08T09:00:00.000Z"),
        durationMinutes: 20,
      },
      actorId,
    );
    await create.execute(
      {
        patientId: patient.id,
        serviceType: "EXAM",
        scheduledAt: new Date("2030-01-09T09:00:00.000Z"),
        durationMinutes: 20,
      },
      actorId,
    );
    const cancelled = await create.execute(
      {
        patientId: patient.id,
        serviceType: "IMAGING",
        scheduledAt: new Date("2030-01-03T11:00:00.000Z"),
        durationMinutes: 30,
      },
      actorId,
    );
    await new CancelReservationUseCase(reservations).execute(cancelled.id, actorId, "Absent");

    const reminders = new ListReservationRemindersUseCase(reservations, () => now);
    const items = await reminders.execute();
    expect(items.map((item) => item.id)).toEqual([today.id, inWindow.id]);

    const byService = await reminders.execute({ serviceType: "LAB" });
    expect(byService.map((item) => item.id)).toEqual([inWindow.id]);

    const byDate = await reminders.execute({ date: "2030-01-01" });
    expect(byDate.map((item) => item.id)).toEqual([today.id]);
  });
});
