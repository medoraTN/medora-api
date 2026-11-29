import { randomUUID } from "node:crypto";
import { prisma } from "../../../src/infrastructure/database/prisma/client";
import { PrismaBedRepository } from "../../../src/infrastructure/database/repositories/prisma-bed.repository";
import { PrismaIcuStayRepository } from "../../../src/infrastructure/database/repositories/prisma-icu-stay.repository";
import { PrismaExamRequestRepository } from "../../../src/infrastructure/database/repositories/prisma-exam-request.repository";
import { PrismaPatientRepository } from "../../../src/infrastructure/database/repositories/prisma-patient.repository";
import { PrismaReservationRepository } from "../../../src/infrastructure/database/repositories/prisma-reservation.repository";
import { PrismaUnitRepository } from "../../../src/infrastructure/database/repositories/prisma-unit.repository";
import { PrismaUserRepository } from "../../../src/infrastructure/database/repositories/prisma-user.repository";
import { PrismaOperatingRoomRepository } from "../../../src/infrastructure/database/repositories/prisma-operating-room.repository";
import { PrismaInterventionRepository } from "../../../src/infrastructure/database/repositories/prisma-intervention.repository";
import { PrismaPharmacyItemRepository } from "../../../src/infrastructure/database/repositories/prisma-pharmacy-item.repository";
import { PrismaPharmacyStockMovementRepository } from "../../../src/infrastructure/database/repositories/prisma-pharmacy-stock-movement.repository";
import { PrismaMedicalRecordRepository } from "../../../src/infrastructure/database/repositories/prisma-medical-record.repository";

const patients = new PrismaPatientRepository(prisma);
const reservations = new PrismaReservationRepository(prisma);
const examRequests = new PrismaExamRequestRepository(prisma);
const users = new PrismaUserRepository(prisma);
const units = new PrismaUnitRepository(prisma);
const beds = new PrismaBedRepository(prisma);
const operatingRooms = new PrismaOperatingRoomRepository(prisma);
const interventions = new PrismaInterventionRepository(prisma);
const icuStays = new PrismaIcuStayRepository(prisma);
const pharmacyItems = new PrismaPharmacyItemRepository(prisma);
const pharmacyMovements = new PrismaPharmacyStockMovementRepository(prisma);
const medicalRecords = new PrismaMedicalRecordRepository(prisma);
const patientIds: string[] = [];
const userIds: string[] = [];
const reservationIds: string[] = [];
const unitIds: string[] = [];
const bedIds: string[] = [];
const operatingRoomIds: string[] = [];
const interventionIds: string[] = [];
const icuStayIds: string[] = [];
const pharmacyItemIds: string[] = [];
const pharmacyMovementIds: string[] = [];
const examRequestIds: string[] = [];
const medicalRecordIds: string[] = [];

function newPatient() {
  const id = randomUUID();
  return {
    recordNumber: `TEST-${id}`,
    firstName: `First-${id.slice(0, 8)}`,
    lastName: "Patient",
    dateOfBirth: new Date("1990-01-01T00:00:00.000Z"),
    sex: "UNKNOWN" as const,
    phone: `+1555${id.replaceAll("-", "").slice(0, 10)}`,
    address: null,
    arrivalReason: "Repository integration test",
    urgencyLevel: 3,
    status: "WAITING" as const,
    internalNotes: null,
  };
}

async function createPatient() {
  const patient = await patients.create(newPatient());
  patientIds.push(patient.id);
  return patient;
}

async function createUser() {
  const id = randomUUID();
  const user = await users.create({
    email: `integration-${id}@example.test`,
    passwordHash: "test-hash-only",
    firstName: "Integration",
    lastName: "User",
    role: "ADMIN",
    isActive: true,
  });
  userIds.push(user.id);
  return user;
}

describe("Prisma repositories against PostgreSQL test database", () => {
  beforeAll(async () => {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl)
      throw new Error("Set TEST_DATABASE_URL before running integration tests");
    const url = new URL(testUrl);
    if (
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.port !== "5433" ||
      !url.pathname.endsWith("/medora_test")
    ) {
      throw new Error(
        "Integration tests are restricted to localhost:5433/medora_test",
      );
    }
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.pharmacyStockMovement.deleteMany({ where: { id: { in: pharmacyMovementIds } } });
    await prisma.clinicalNote.deleteMany({
      where: { medicalRecordId: { in: medicalRecordIds } },
    });
    await prisma.medicalRecord.deleteMany({ where: { id: { in: medicalRecordIds } } });
    await prisma.pharmacyItem.deleteMany({ where: { id: { in: pharmacyItemIds } } });
    await prisma.surgicalInterventionHistory.deleteMany({
      where: { interventionId: { in: interventionIds } },
    });
    await prisma.surgicalIntervention.deleteMany({
      where: { id: { in: interventionIds } },
    });
    await prisma.operatingRoom.deleteMany({
      where: { id: { in: operatingRoomIds } },
    });
    await prisma.icuStayHistory.deleteMany({ where: { stayId: { in: icuStayIds } } });
    await prisma.icuStay.deleteMany({ where: { id: { in: icuStayIds } } });
    await prisma.bedAssignmentHistory.deleteMany({
      where: {
        OR: [
          { bedId: { in: bedIds } },
          { fromBedId: { in: bedIds } },
          { toBedId: { in: bedIds } },
        ],
      },
    });
    await prisma.bed.deleteMany({ where: { id: { in: bedIds } } });
    await prisma.unit.deleteMany({ where: { id: { in: unitIds } } });
    await prisma.examRequest.deleteMany({ where: { id: { in: examRequestIds } } });
    await prisma.reservationHistory.deleteMany({
      where: { reservationId: { in: reservationIds } },
    });
    await prisma.reservation.deleteMany({
      where: { id: { in: reservationIds } },
    });
    await prisma.patient.deleteMany({ where: { id: { in: patientIds } } });
    await prisma.userAuditLog.deleteMany({
      where: {
        OR: [
          { actorUserId: { in: userIds } },
          { targetUserId: { in: userIds } },
        ],
      },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  it("persists and retrieves patients through repository queries", async () => {
    const input = newPatient();
    const created = await patients.create(input);
    patientIds.push(created.id);

    await expect(patients.findById(created.id)).resolves.toMatchObject({
      id: created.id,
      phone: input.phone,
    });
    await expect(
      patients.findByRecordNumber(input.recordNumber),
    ).resolves.toMatchObject({ id: created.id });
    await expect(patients.findByPhone(input.phone)).resolves.toMatchObject({
      id: created.id,
    });
    await expect(
      patients.list({ page: 1, pageSize: 10, search: input.firstName }),
    ).resolves.toMatchObject({
      items: [expect.objectContaining({ id: created.id })],
      total: 1,
    });
    await expect(
      patients.list({ page: 1, pageSize: 10, search: input.recordNumber }),
    ).resolves.toMatchObject({ total: 1 });
    await expect(
      patients.list({ page: 1, pageSize: 10, search: input.phone }),
    ).resolves.toMatchObject({ total: 1 });
  });

  it("enforces unique dossier number and phone constraints in PostgreSQL", async () => {
    const original = await createPatient();
    await expect(
      patients.create({ ...newPatient(), recordNumber: original.recordNumber }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(
      patients.create({ ...newPatient(), phone: original.phone }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("filters and pages patient results with a stable total", async () => {
    const cohort = `Page-${randomUUID()}`;
    const created = await Promise.all(
      Array.from({ length: 3 }, () =>
        patients.create({ ...newPatient(), lastName: cohort }),
      ),
    );
    patientIds.push(...created.map((patient) => patient.id));

    const firstPage = await patients.list({
      page: 1,
      pageSize: 2,
      search: cohort,
    });
    const secondPage = await patients.list({
      page: 2,
      pageSize: 2,
      search: cohort,
    });

    expect(firstPage).toMatchObject({
      page: 1,
      pageSize: 2,
      total: 3,
      totalPages: 2,
    });
    expect(firstPage.items).toHaveLength(2);
    expect(secondPage).toMatchObject({
      page: 2,
      pageSize: 2,
      total: 3,
      totalPages: 2,
    });
    expect(secondPage.items).toHaveLength(1);
    expect(
      [...firstPage.items, ...secondPage.items]
        .map((patient) => patient.id)
        .sort(),
    ).toEqual(created.map((patient) => patient.id).sort());
  });

  it("persists users and reservations and records status changes transactionally", async () => {
    const user = await createUser();
    const patient = await createPatient();
    await expect(
      reservations.create(
        {
          patientId: "missing-patient",
          serviceType: "IMAGING",
          service: "Emergency imaging",
          practitioner: null,
          examination: null,
          roomId: null,
          scheduledAt: new Date(Date.now() + 60_000),
          durationMinutes: 30,
          status: "PENDING",
        },
        user.id,
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const reservation = await reservations.create(
      {
        patientId: patient.id,
        serviceType: "IMAGING",
        service: "Emergency imaging",
        practitioner: null,
        examination: "X-ray",
        roomId: null,
        scheduledAt: new Date(Date.now() + 60_000),
        durationMinutes: 30,
        status: "PENDING",
      },
      user.id,
    );
    reservationIds.push(reservation.id);

    await expect(users.findByEmail(user.email)).resolves.toMatchObject({
      id: user.id,
    });
    await expect(reservations.findById(reservation.id)).resolves.toMatchObject({
      patientId: patient.id,
      serviceType: "IMAGING",
    });
    await expect(reservations.listByPatient(patient.id)).resolves.toEqual([
      expect.objectContaining({ id: reservation.id }),
    ]);
    await expect(
      reservations.list({
        date: reservation.scheduledAt.toISOString().slice(0, 10),
        status: "PENDING",
        patientId: patient.id,
        serviceType: "IMAGING",
      }),
    ).resolves.toEqual([expect.objectContaining({ id: reservation.id })]);

    await expect(
      reservations.update(
        reservation.id,
        {
          service: "Updated imaging",
          status: "CONFIRMED",
        },
        user.id,
      ),
    ).resolves.toMatchObject({
      service: "Updated imaging",
      status: "CONFIRMED",
    });
    await expect(
      reservations.updateStatus(reservation.id, "COMPLETED", user.id),
    ).resolves.toMatchObject({ status: "COMPLETED" });
    await expect(
      reservations.update("missing-reservation", { service: "No record" }, user.id),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(reservations.history(reservation.id)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: "CREATED", actorUserId: user.id }),
        expect.objectContaining({ action: "STATUS_CHANGED" }),
      ]),
    );

    const updated = await patients.updateStatus(
      patient.id,
      "WAITING",
      "IN_PROGRESS",
      user.id,
    );
    expect(updated.status).toBe("IN_PROGRESS");
    await expect(
      prisma.patientStatusHistory.findFirst({
        where: { patientId: patient.id },
      }),
    ).resolves.toMatchObject({
      previousStatus: "WAITING",
      status: "IN_PROGRESS",
      changedById: user.id,
      changedAt: expect.any(Date),
    });

    await expect(
      patients.updateStatus(patient.id, "WAITING", "CANCELLED", user.id),
    ).rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION" });
    await expect(
      prisma.patient.findUnique({ where: { id: patient.id } }),
    ).resolves.toMatchObject({ status: "IN_PROGRESS" });
    await expect(
      prisma.patientStatusHistory.count({ where: { patientId: patient.id } }),
    ).resolves.toBe(1);

    const rollbackPatient = await createPatient();
    await expect(
      patients.updateStatus(
        rollbackPatient.id,
        "WAITING",
        "IN_PROGRESS",
        "missing-user",
      ),
    ).rejects.toMatchObject({ code: "P2003" });
    await expect(
      prisma.patient.findUnique({ where: { id: rollbackPatient.id } }),
    ).resolves.toMatchObject({ status: "WAITING" });
    await expect(
      prisma.patientStatusHistory.count({
        where: { patientId: rollbackPatient.id },
      }),
    ).resolves.toBe(0);
  });

  it("persists exam requests and filters by bucket and patient", async () => {
    const user = await createUser();
    const patient = await createPatient();
    const requestedAt = new Date("2030-03-01T08:00:00.000Z");

    await expect(examRequests.create({
      patientId: "missing-patient",
      type: "BIOLOGY",
      description: "NFS",
      requestedAt,
      priority: "ROUTINE",
      status: "REQUESTED",
      resultNote: null,
      resultLink: null,
      scheduledAt: null,
      createdById: user.id,
    })).rejects.toMatchObject({ code: "NOT_FOUND" });

    const exam = await examRequests.create({
      patientId: patient.id,
      type: "RADIOLOGY",
      description: "Radio thorax",
      requestedAt,
      priority: "URGENT",
      status: "REQUESTED",
      resultNote: null,
      resultLink: null,
      scheduledAt: null,
      createdById: user.id,
    });
    examRequestIds.push(exam.id);

    await expect(examRequests.list({ bucket: "pending", patientId: patient.id }))
      .resolves.toEqual([expect.objectContaining({ id: exam.id })]);
    await expect(examRequests.list({ bucket: "today", date: "2030-03-01" }))
      .resolves.toEqual([expect.objectContaining({ id: exam.id })]);
    await expect(examRequests.listByPatient(patient.id))
      .resolves.toEqual([expect.objectContaining({ id: exam.id, type: "RADIOLOGY" })]);

    const withResult = await examRequests.update(exam.id, {
      status: "RESULT_AVAILABLE",
      resultNote: "RAS",
      resultLink: "https://files.example/result.pdf",
    });
    expect(withResult).toMatchObject({ status: "RESULT_AVAILABLE", resultNote: "RAS" });
    await expect(examRequests.list({ bucket: "available" }))
      .resolves.toEqual(expect.arrayContaining([expect.objectContaining({ id: exam.id })]));
    await expect(examRequests.update("missing-exam", { description: "No record" }))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("persists safe user management changes with audit rows transactionally", async () => {
    const actor = await createUser();
    const target = await users.createManagedUser(
      {
        email: `managed-${randomUUID()}@example.test`,
        passwordHash: "hashed-test-password",
        firstName: "Managed",
        lastName: "User",
        role: "MEDICAL",
        isActive: true,
      },
      actor.id,
    );
    userIds.push(target.id);
    expect("passwordHash" in target).toBe(false);

    await expect(
      users.listUsers({ page: 1, pageSize: 10, search: target.email }),
    ).resolves.toMatchObject({
      items: [expect.objectContaining({ id: target.id })],
      total: 1,
    });
    await users.updateRole(target.id, "ADMIN", actor.id);
    await users.setActive(target.id, false, actor.id);
    await users.setActive(target.id, true, actor.id);
    await users.resetPassword(target.id, "new-hash", actor.id);

    const events = await prisma.userAuditLog.findMany({
      where: { targetUserId: target.id },
      orderBy: { createdAt: "asc" },
    });
    expect(events.map((event) => event.action)).toEqual([
      "USER_CREATED",
      "USER_ROLE_CHANGED",
      "USER_DEACTIVATED",
      "USER_REACTIVATED",
      "USER_PASSWORD_RESET",
    ]);
    expect(events.every((event) => event.actorUserId === actor.id)).toBe(true);
    expect(JSON.stringify(events)).not.toContain("new-hash");
  });

  it("persists units, beds, assignments, transfers and history", async () => {
    const actor = await createUser();
    const patient = await createPatient();
    const unit = await units.create({
      name: `Urgence-${randomUUID().slice(0, 8)}`,
      kind: "EMERGENCY",
    });
    unitIds.push(unit.id);

    const bedA = await beds.create({
      unitId: unit.id,
      code: "A-01",
      type: "STANDARD",
      status: "FREE",
      currentPatientId: null,
    });
    const bedB = await beds.create({
      unitId: unit.id,
      code: "A-02",
      type: "MONITORING",
      status: "FREE",
      currentPatientId: null,
    });
    bedIds.push(bedA.id, bedB.id);

    await expect(
      beds.create({
        unitId: unit.id,
        code: "A-01",
        type: "STANDARD",
        status: "FREE",
        currentPatientId: null,
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const occupied = await beds.assignPatient(bedA.id, patient.id, actor.id);
    expect(occupied).toMatchObject({
      status: "OCCUPIED",
      currentPatientId: patient.id,
    });
    await expect(
      beds.assignPatient(bedA.id, patient.id, actor.id),
    ).rejects.toMatchObject({
      code: "BED_NOT_AVAILABLE",
    });

    const transferred = await beds.transferPatient(bedA.id, bedB.id, actor.id);
    expect(transferred.from).toMatchObject({
      id: bedA.id,
      status: "FREE",
      currentPatientId: null,
    });
    expect(transferred.to).toMatchObject({
      id: bedB.id,
      status: "OCCUPIED",
      currentPatientId: patient.id,
    });

    const released = await beds.releasePatient(bedB.id, actor.id);
    expect(released).toMatchObject({ status: "FREE", currentPatientId: null });

    await expect(
      beds.list({ unitId: unit.id, status: "FREE" }),
    ).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: bedA.id }),
        expect.objectContaining({ id: bedB.id }),
      ]),
    );
    await expect(beds.list({ unitKind: "EMERGENCY" })).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: bedA.id })]),
    );

    const history = await beds.listHistory(bedB.id);
    expect(history.map((entry) => entry.event)).toEqual(
      expect.arrayContaining(["TRANSFERRED", "RELEASED"]),
    );
  });

  it("persists operating rooms and interventions with history and serializes overlapping bookings", async () => {
    const actor = await createUser();
    const patient = await createPatient();
    const room = await operatingRooms.create({
      name: `Bloc-${randomUUID().slice(0, 8)}`,
      service: "Chirurgie",
    });
    operatingRoomIds.push(room.id);
    expect(room.status).toBe("AVAILABLE");

    const start = new Date(Date.now() + 5 * 86_400_000);
    start.setUTCHours(10, 0, 0, 0);
    const input = {
      patientId: patient.id,
      operatingRoomId: room.id,
      surgeon: "Dr Integration",
      scheduledAt: start,
      durationMinutes: 60,
    };
    const attempts = await Promise.allSettled([
      interventions.create(input, actor.id),
      interventions.create(
        { ...input, scheduledAt: new Date(start.getTime() + 30 * 60_000) },
        actor.id,
      ),
    ]);
    const successful = attempts.filter(
      (result) => result.status === "fulfilled",
    );
    const rejected = attempts.filter((result) => result.status === "rejected");
    expect(successful).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    if (successful[0].status !== "fulfilled")
      throw new Error("Expected one intervention to be created");
    const intervention = successful[0].value;
    interventionIds.push(intervention.id);

    await expect(
      interventions.list({
        date: start.toISOString().slice(0, 10),
        operatingRoomId: room.id,
        status: "PLANNED",
      }),
    ).resolves.toEqual([
      expect.objectContaining({ id: intervention.id, patientId: patient.id }),
    ]);
    const updated = await interventions.update(
      intervention.id,
      { status: "IN_PROGRESS" },
      actor.id,
    );
    expect(updated.status).toBe("IN_PROGRESS");
    await interventions.update(
      intervention.id,
      { status: "COMPLETED" },
      actor.id,
    );
    const history = await interventions.history(intervention.id);
    expect(history).toHaveLength(3);
    expect(history.map((event) => event.action)).toEqual(
      expect.arrayContaining(["CREATED", "STATUS_CHANGED"]),
    );
    expect(history.every((event) => event.actorUserId === actor.id)).toBe(true);
    const afterCompletion = await interventions.create(
      { ...input, scheduledAt: new Date(start.getTime() + 30 * 60_000) },
      actor.id,
    );
    interventionIds.push(afterCompletion.id);
    expect(afterCompletion.status).toBe("PLANNED");
  });

  it("persists ICU stays, condition changes and discharge history", async () => {
    const actor = await createUser();
    const patient = await createPatient();
    const unit = await units.create({ name: `ICU-${randomUUID().slice(0, 8)}`, kind: "ICU" });
    unitIds.push(unit.id);
    const bed = await beds.create({
      unitId: unit.id,
      code: "ICU-01",
      type: "MONITORING",
      status: "FREE",
      currentPatientId: null,
    });
    bedIds.push(bed.id);
    await beds.assignPatient(bed.id, patient.id, actor.id);

    const stay = await icuStays.admit({
      patientId: patient.id,
      bedId: bed.id,
      condition: "WATCH",
      internalNotes: "Admission",
      actorUserId: actor.id,
    });
    icuStayIds.push(stay.id);

    await expect(icuStays.updateCondition(stay.id, "CRITICAL", actor.id)).resolves.toMatchObject({
      condition: "CRITICAL",
    });
    await expect(icuStays.updateNotes(stay.id, "Notes ICU", actor.id)).resolves.toMatchObject({
      internalNotes: "Notes ICU",
    });
    await expect(icuStays.discharge(stay.id, actor.id)).resolves.toMatchObject({
      dischargedById: actor.id,
    });
    await expect(icuStays.list({ activeOnly: true })).resolves.not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: stay.id })]),
    );

    const history = await icuStays.listHistory(stay.id);
    expect(history.map((entry) => entry.event)).toEqual(
      expect.arrayContaining(["ADMITTED", "CONDITION_CHANGED", "NOTES_UPDATED", "DISCHARGED"]),
    );
  });

  it("persists a medical record with chronological clinical notes", async () => {
    const author = await createUser();
    const patient = await createPatient();
    const record = await medicalRecords.create({
      patientId: patient.id,
      admissionReason: patient.arrivalReason,
      allergies: null,
      essentialHistory: null,
      diagnosis: null,
    });
    medicalRecordIds.push(record.id);

    await expect(medicalRecords.update(record.id, {
      allergies: "Pénicilline",
      diagnosis: "Suspicion angor",
    })).resolves.toMatchObject({ allergies: "Pénicilline", diagnosis: "Suspicion angor" });

    const first = await medicalRecords.addNote({
      medicalRecordId: record.id,
      content: "ECG en cours",
      authorId: author.id,
    });
    const second = await medicalRecords.addNote({
      medicalRecordId: record.id,
      content: "Troponines négatives",
      authorId: author.id,
    });
    expect(first.author.id).toBe(author.id);
    const withNotes = await medicalRecords.findByPatientIdWithNotes(patient.id);
    expect(withNotes?.notes.map((note) => note.content)).toEqual([
      "ECG en cours",
      "Troponines négatives",
    ]);
    expect(second.createdAt.getTime()).toBeGreaterThanOrEqual(first.createdAt.getTime());
  });

  it("persists pharmacy catalogue items, search, updates and deactivation", async () => {
    const suffix = randomUUID().slice(0, 8);
    const item = await pharmacyItems.create({
      name: `Integration medicine ${suffix}`,
      category: "MEDICATION",
      unit: "box",
      quantity: 12,
      alertThreshold: 3,
    });
    pharmacyItemIds.push(item.id);
    await expect(pharmacyItems.findById(item.id)).resolves.toMatchObject({ quantity: 12, isActive: true });
    await expect(pharmacyItems.list({ search: suffix, category: "MEDICATION" })).resolves.toEqual([
      expect.objectContaining({ id: item.id }),
    ]);
    await expect(pharmacyItems.update(item.id, { quantity: 0 })).resolves.toMatchObject({ quantity: 0 });
    await expect(pharmacyItems.deactivate(item.id)).resolves.toMatchObject({ isActive: false });
    await expect(pharmacyItems.list()).resolves.not.toEqual(expect.arrayContaining([expect.objectContaining({ id: item.id })]));
    await expect(pharmacyItems.list({ active: false, search: suffix })).resolves.toEqual([
      expect.objectContaining({ id: item.id, isActive: false }),
    ]);
  });

  it("persists stock movements atomically and filters movement history", async () => {
    const actor = await createUser();
    const suffix = randomUUID().slice(0, 8);
    const item = await pharmacyItems.create({ name: `Movement test ${suffix}`, category: "CONSUMABLE", unit: "piece", quantity: 10, alertThreshold: 2 });
    pharmacyItemIds.push(item.id);
    const outgoing = await pharmacyMovements.create({ itemId: item.id, userId: actor.id, type: "OUT", quantity: 4, reason: "USAGE", occurredAt: new Date("2026-11-20T12:00:00.000Z"), comment: "Used in service" });
    pharmacyMovementIds.push(outgoing.id);
    await expect(pharmacyItems.findById(item.id)).resolves.toMatchObject({ quantity: 6 });
    const incoming = await pharmacyMovements.create({ itemId: item.id, userId: actor.id, type: "IN", quantity: 3, occurredAt: new Date("2026-11-21T12:00:00.000Z"), comment: "Return" });
    pharmacyMovementIds.push(incoming.id);
    await expect(pharmacyItems.findById(item.id)).resolves.toMatchObject({ quantity: 9 });
    await expect(pharmacyMovements.listByItem(item.id)).resolves.toEqual([
      expect.objectContaining({ id: incoming.id, userId: actor.id }),
      expect.objectContaining({ id: outgoing.id, reason: "USAGE" }),
    ]);
    await expect(pharmacyMovements.list({ type: "OUT", itemId: item.id, dateFrom: new Date("2026-11-20T00:00:00.000Z"), dateTo: new Date("2026-11-20T23:59:59.999Z") })).resolves.toEqual([
      expect.objectContaining({ id: outgoing.id, itemName: item.name }),
    ]);
    await expect(pharmacyMovements.create({ itemId: item.id, userId: actor.id, type: "OUT", quantity: 100, reason: "LOSS", occurredAt: new Date() })).rejects.toMatchObject({ code: "INSUFFICIENT_STOCK" });
    await expect(pharmacyItems.findById(item.id)).resolves.toMatchObject({ quantity: 9 });
  });
});
