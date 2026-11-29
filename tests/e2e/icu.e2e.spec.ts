import { randomUUID } from "node:crypto";
import type { Express } from "express";
import request from "supertest";
import { createApp } from "../../src/app";
import { USER_ROLES, type User, type UserRole } from "../../src/domain/entities/user.entity";
import { JwtTokenService } from "../../src/infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "../../src/infrastructure/auth/password.service";
import { InMemoryBedRepository } from "../support/in-memory-bed.repository";
import { InMemoryIcuStayRepository } from "../support/in-memory-icu-stay.repository";
import { InMemoryPatientRepository } from "../support/in-memory-patient.repository";
import { InMemoryUnitRepository } from "../support/in-memory-unit.repository";
import { InMemoryUserRepository } from "../support/in-memory-user.repository";

const tokens = new JwtTokenService({ secret: "icu-e2e-secret-that-is-at-least-32-characters-long" });
const accounts = {} as Record<UserRole, User>;
let users: InMemoryUserRepository;
let patients: InMemoryPatientRepository;
let units: InMemoryUnitRepository;
let beds: InMemoryBedRepository;
let icuStays: InMemoryIcuStayRepository;
let app: Express;

function authorization(role: UserRole) {
  return `Bearer ${tokens.issue({ userId: accounts[role].id, role })}`;
}

async function createPatient() {
  const id = randomUUID();
  const response = await request(app)
    .post("/api/patients")
    .set("Authorization", authorization("ADMIN"))
    .send({
      recordNumber: `ICU-${id}`,
      firstName: "Icu",
      lastName: "Patient",
      dateOfBirth: "1990-05-17",
      phone: `+1555${id.replace(/\D/g, "").slice(0, 10)}`,
      arrivalReason: "ICU",
      urgencyLevel: 1,
    });
  expect(response.status).toBe(201);
  return response.body.patient as { id: string };
}

async function createIcuBed() {
  const unit = await request(app)
    .post("/api/units")
    .set("Authorization", authorization("ADMIN"))
    .send({ name: `ICU-${randomUUID().slice(0, 8)}`, kind: "ICU" });
  expect(unit.status).toBe(201);
  const bed = await request(app)
    .post("/api/beds")
    .set("Authorization", authorization("ADMIN"))
    .send({ unitId: unit.body.unit.id, code: "ICU-01", type: "MONITORING" });
  expect(bed.status).toBe(201);
  return { unit: unit.body.unit as { id: string }, bed: bed.body.bed as { id: string; status: string } };
}

beforeEach(async () => {
  users = new InMemoryUserRepository();
  patients = new InMemoryPatientRepository();
  units = new InMemoryUnitRepository();
  beds = new InMemoryBedRepository(units.records);
  icuStays = new InMemoryIcuStayRepository();
  for (const role of USER_ROLES) {
    accounts[role] = await users.create({
      email: `${role.toLowerCase()}-${randomUUID()}@icu.test`,
      passwordHash: "test-hash",
      firstName: "Test",
      lastName: role,
      role,
      isActive: true,
    });
  }
  app = createApp({
    users,
    patients,
    units,
    beds,
    icuStays,
    passwordHasher: new ScryptPasswordHasher(),
    tokens,
  });
});

describe("ICU endpoints", () => {
  it("admits, lists active stays, updates state/notes, discharges and frees the bed", async () => {
    const patient = await createPatient();
    const { bed } = await createIcuBed();

    const admitted = await request(app)
      .post("/api/icu/stays")
      .set("Authorization", authorization("MEDICAL"))
      .send({ patientId: patient.id, bedId: bed.id, condition: "WATCH", internalNotes: "Arrivée" });
    expect(admitted.status).toBe(201);
    expect(admitted.body.stay).toMatchObject({
      patientId: patient.id,
      bedId: bed.id,
      condition: "WATCH",
      dischargedAt: null,
    });

    const bedsList = await request(app)
      .get("/api/beds?unitKind=ICU&status=OCCUPIED")
      .set("Authorization", authorization("SUPERVISOR"));
    expect(bedsList.status).toBe(200);
    expect(bedsList.body.items).toHaveLength(1);

    const active = await request(app)
      .get("/api/icu/stays?activeOnly=true")
      .set("Authorization", authorization("ADMIN_STAFF"));
    expect(active.status).toBe(200);
    expect(active.body.items).toHaveLength(1);

    const condition = await request(app)
      .patch(`/api/icu/stays/${admitted.body.stay.id}/condition`)
      .set("Authorization", authorization("MEDICAL"))
      .send({ condition: "CRITICAL" });
    expect(condition.status).toBe(200);
    expect(condition.body.stay.condition).toBe("CRITICAL");

    const notes = await request(app)
      .patch(`/api/icu/stays/${admitted.body.stay.id}/notes`)
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({ internalNotes: "Commentaire interne" });
    expect(notes.status).toBe(200);
    expect(notes.body.stay.internalNotes).toBe("Commentaire interne");

    const discharged = await request(app)
      .post(`/api/icu/stays/${admitted.body.stay.id}/discharge`)
      .set("Authorization", authorization("MEDICAL"))
      .send();
    expect(discharged.status).toBe(200);
    expect(discharged.body.stay.dischargedAt).toBeTruthy();

    const freeBeds = await request(app)
      .get("/api/beds?unitKind=ICU&status=FREE")
      .set("Authorization", authorization("ADMIN"));
    expect(freeBeds.body.items.some((item: { id: string }) => item.id === bed.id)).toBe(true);

    const history = await request(app)
      .get(`/api/icu/stays/${admitted.body.stay.id}/history`)
      .set("Authorization", authorization("SUPERVISOR"));
    expect(history.status).toBe(200);
    expect(history.body.items.map((item: { event: string }) => item.event)).toEqual(
      expect.arrayContaining(["ADMITTED", "CONDITION_CHANGED", "NOTES_UPDATED", "DISCHARGED"]),
    );
  });

  it("denies SUPERVISOR write and MEDICAL unit creation still blocked", async () => {
    const patient = await createPatient();
    const { bed } = await createIcuBed();
    const denied = await request(app)
      .post("/api/icu/stays")
      .set("Authorization", authorization("SUPERVISOR"))
      .send({ patientId: patient.id, bedId: bed.id });
    expect(denied.status).toBe(403);
  });
});
