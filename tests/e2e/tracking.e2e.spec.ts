import { randomUUID } from "node:crypto";
import type { Express } from "express";
import request from "supertest";
import { createApp } from "../../src/app";
import { USER_ROLES, type User, type UserRole } from "../../src/domain/entities/user.entity";
import { JwtTokenService } from "../../src/infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "../../src/infrastructure/auth/password.service";
import { InMemoryBedRepository } from "../support/in-memory-bed.repository";
import { InMemoryIcuStayRepository } from "../support/in-memory-icu-stay.repository";
import { InMemoryInterventionRepository } from "../support/in-memory-intervention.repository";
import { InMemoryOperatingRoomRepository } from "../support/in-memory-operating-room.repository";
import { InMemoryPatientRepository } from "../support/in-memory-patient.repository";
import { InMemoryUnitRepository } from "../support/in-memory-unit.repository";
import { InMemoryUserRepository } from "../support/in-memory-user.repository";

const tokens = new JwtTokenService({ secret: "tracking-e2e-secret-that-is-at-least-32-chars" });
const accounts = {} as Record<UserRole, User>;
let users: InMemoryUserRepository;
let patients: InMemoryPatientRepository;
let units: InMemoryUnitRepository;
let beds: InMemoryBedRepository;
let icuStays: InMemoryIcuStayRepository;
let rooms: InMemoryOperatingRoomRepository;
let interventions: InMemoryInterventionRepository;
let app: Express;

function authorization(role: UserRole) {
  return `Bearer ${tokens.issue({ userId: accounts[role].id, role })}`;
}

async function createPatient(prefix: string) {
  const id = randomUUID();
  const response = await request(app)
    .post("/api/patients")
    .set("Authorization", authorization("ADMIN"))
    .send({
      recordNumber: `${prefix}-${id}`,
      firstName: prefix,
      lastName: "Track",
      dateOfBirth: "1990-05-17",
      phone: `+1555${id.replace(/\D/g, "").slice(0, 10)}`,
      arrivalReason: "Track",
      urgencyLevel: 2,
    });
  expect(response.status).toBe(201);
  return response.body.patient as { id: string };
}

beforeEach(async () => {
  users = new InMemoryUserRepository();
  patients = new InMemoryPatientRepository();
  units = new InMemoryUnitRepository();
  beds = new InMemoryBedRepository(units.records);
  icuStays = new InMemoryIcuStayRepository();
  rooms = new InMemoryOperatingRoomRepository();
  interventions = new InMemoryInterventionRepository(rooms);
  for (const role of USER_ROLES) {
    accounts[role] = await users.create({
      email: `${role.toLowerCase()}-${randomUUID()}@track.test`,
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
    operatingRooms: rooms,
    interventions,
    passwordHasher: new ScryptPasswordHasher(),
    tokens,
  });
});

describe("tracking endpoints", () => {
  it("returns a unified active Bloc + ICU view with filters", async () => {
    const icuPatient = await createPatient("ICU");
    const orPatient = await createPatient("OR");
    const unit = await request(app)
      .post("/api/units")
      .set("Authorization", authorization("ADMIN"))
      .send({ name: `ICU-${randomUUID().slice(0, 6)}`, kind: "ICU" });
    const bed = await request(app)
      .post("/api/beds")
      .set("Authorization", authorization("ADMIN"))
      .send({ unitId: unit.body.unit.id, code: "ICU-09", type: "MONITORING" });
    await request(app)
      .post("/api/icu/stays")
      .set("Authorization", authorization("MEDICAL"))
      .send({
        patientId: icuPatient.id,
        bedId: bed.body.bed.id,
        condition: "WATCH",
        internalNotes: "Suivi",
      });

    const room = await request(app)
      .post("/api/operating-rooms")
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({ name: "Salle 1", service: "Chirurgie" });
    expect(room.status).toBe(201);

    const scheduledAt = new Date(Date.now() + 2 * 86_400_000);
    scheduledAt.setUTCHours(10, 30, 0, 0);
    const day = scheduledAt.toISOString().slice(0, 10);
    const intervention = await request(app)
      .post("/api/interventions")
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({
        patientId: orPatient.id,
        operatingRoomId: room.body.room.id,
        surgeon: "Dr Bloc",
        scheduledAt: scheduledAt.toISOString(),
        durationMinutes: 60,
      });
    expect(intervention.status).toBe(201);

    const all = await request(app)
      .get(`/api/tracking?date=${day}`)
      .set("Authorization", authorization("SUPERVISOR"));
    expect(all.status).toBe(200);
    expect(all.body.items).toHaveLength(2);
    expect(all.body.items.map((item: { kind: string }) => item.kind).sort()).toEqual(["ICU", "OR"]);

    const icuOnly = await request(app)
      .get(`/api/tracking?service=ICU&date=${day}`)
      .set("Authorization", authorization("SUPERVISOR"));
    expect(icuOnly.body.items).toHaveLength(1);
    expect(icuOnly.body.items[0]).toMatchObject({
      kind: "ICU",
      location: "ICU-09",
      status: "WATCH",
      lastComment: "Suivi",
      patientId: icuPatient.id,
    });

    const orPlanned = await request(app)
      .get(`/api/tracking?service=OR&status=PLANNED&date=${day}`)
      .set("Authorization", authorization("ADMIN"));
    expect(orPlanned.body.items).toHaveLength(1);
    expect(orPlanned.body.items[0]).toMatchObject({
      kind: "OR",
      location: "Salle 1",
      status: "PLANNED",
      patientId: orPatient.id,
    });
  });
});
