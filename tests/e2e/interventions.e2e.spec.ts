import { randomUUID } from "node:crypto";
import type { Express } from "express";
import request from "supertest";
import { createApp } from "../../src/app";
import {
  USER_ROLES,
  type User,
  type UserRole,
} from "../../src/domain/entities/user.entity";
import { JwtTokenService } from "../../src/infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "../../src/infrastructure/auth/password.service";
import { InMemoryInterventionRepository } from "../support/in-memory-intervention.repository";
import { InMemoryOperatingRoomRepository } from "../support/in-memory-operating-room.repository";
import { InMemoryPatientRepository } from "../support/in-memory-patient.repository";
import { InMemoryUserRepository } from "../support/in-memory-user.repository";

const tokens = new JwtTokenService({
  secret: "interventions-e2e-secret-that-is-at-least-32-characters",
});
const accounts = {} as Record<UserRole, User>;
let users: InMemoryUserRepository;
let patients: InMemoryPatientRepository;
let rooms: InMemoryOperatingRoomRepository;
let interventions: InMemoryInterventionRepository;
let app: Express;

function authorization(role: UserRole) {
  return `Bearer ${tokens.issue({ userId: accounts[role].id, role })}`;
}

beforeEach(async () => {
  users = new InMemoryUserRepository();
  patients = new InMemoryPatientRepository();
  rooms = new InMemoryOperatingRoomRepository();
  interventions = new InMemoryInterventionRepository(rooms);
  for (const role of USER_ROLES) {
    accounts[role] = await users.create({
      email: `${role.toLowerCase()}-${randomUUID()}@ops.test`,
      passwordHash: "test",
      firstName: "Test",
      lastName: role,
      role,
      isActive: true,
    });
  }
  app = createApp({
    users,
    patients,
    operatingRooms: rooms,
    interventions,
    passwordHasher: new ScryptPasswordHasher(),
    tokens,
  });
});

describe("operating rooms and interventions endpoints", () => {
  it("creates rooms, schedules interventions, rejects overlap, and writes history", async () => {
    const roomResponse = await request(app)
      .post("/api/operating-rooms")
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({ name: "Bloc A", service: "Chirurgie" });
    expect(roomResponse.status).toBe(201);
    const roomId = roomResponse.body.room.id as string;
    const patientResponse = await request(app)
      .post("/api/patients")
      .set("Authorization", authorization("ADMIN"))
      .send({
        recordNumber: "OPS-1",
        firstName: "Alex",
        lastName: "Patient",
        dateOfBirth: "1990-05-17",
        phone: "+15551234567",
        arrivalReason: "Test",
        urgencyLevel: 2,
      });
    const patientId = patientResponse.body.patient.id as string;
    const scheduledAt = new Date(Date.now() + 2 * 86_400_000);
    scheduledAt.setUTCHours(10, 0, 0, 0);
    const input = {
      patientId,
      operatingRoomId: roomId,
      surgeon: "Dr Test",
      scheduledAt: scheduledAt.toISOString(),
      durationMinutes: 60,
    };
    const created = await request(app)
      .post("/api/interventions")
      .set("Authorization", authorization("MEDICAL"))
      .send(input);
    expect(created.status).toBe(201);
    expect(created.body.intervention.status).toBe("PLANNED");

    const filtered = await request(app)
      .get(
        `/api/interventions?date=${scheduledAt.toISOString().slice(0, 10)}&operatingRoomId=${roomId}&status=PLANNED`,
      )
      .set("Authorization", authorization("SUPERVISOR"));
    expect(filtered.status).toBe(200);
    expect(filtered.body.items).toEqual([
      expect.objectContaining({ id: created.body.intervention.id }),
    ]);

    const missingPatient = await request(app)
      .post("/api/interventions")
      .set("Authorization", authorization("MEDICAL"))
      .send({ ...input, patientId: "missing-patient" });
    expect(missingPatient.status).toBe(404);
    expect(missingPatient.body.error.code).toBe("NOT_FOUND");

    const overlap = await request(app)
      .post("/api/interventions")
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({
        ...input,
        scheduledAt: new Date(
          scheduledAt.getTime() + 30 * 60_000,
        ).toISOString(),
      });
    expect(overlap.status).toBe(409);
    expect(overlap.body.error.code).toBe("ROOM_SCHEDULE_CONFLICT");

    const adjacent = await request(app)
      .post("/api/interventions")
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({
        ...input,
        scheduledAt: new Date(
          scheduledAt.getTime() + 60 * 60_000,
        ).toISOString(),
      });
    expect(adjacent.status).toBe(201);
    const history = await request(app)
      .get(`/api/interventions/${created.body.intervention.id}/history`)
      .set("Authorization", authorization("SUPERVISOR"));
    expect(history.status).toBe(200);
    expect(history.body.items).toHaveLength(1);
    expect(history.body.items[0]).toMatchObject({
      action: "CREATED",
      actorUserId: accounts.MEDICAL.id,
    });
  });

  it("enforces write roles and allows read-only supervisors", async () => {
    const denied = await request(app)
      .post("/api/operating-rooms")
      .set("Authorization", authorization("SUPERVISOR"))
      .send({ name: "Denied", service: "Bloc" });
    expect(denied.status).toBe(403);
    const created = await request(app)
      .post("/api/operating-rooms")
      .set("Authorization", authorization("ADMIN"))
      .send({ name: "Bloc B", service: "Orthopédie" });
    expect(created.status).toBe(201);
    const list = await request(app)
      .get("/api/operating-rooms")
      .set("Authorization", authorization("SUPERVISOR"));
    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    const statusUpdate = await request(app)
      .patch(`/api/operating-rooms/${created.body.room.id}/status`)
      .set("Authorization", authorization("MEDICAL"))
      .send({ status: "PREPARING" });
    expect(statusUpdate.status).toBe(200);
    expect(statusUpdate.body.room.status).toBe("PREPARING");
    const invalidStatus = await request(app)
      .patch(`/api/operating-rooms/${created.body.room.id}/status`)
      .set("Authorization", authorization("ADMIN"))
      .send({ status: "UNKNOWN" });
    expect(invalidStatus.status).toBe(400);
    expect(invalidStatus.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("updates and cancels only valid interventions and keeps the history", async () => {
    const room = await rooms.create({ name: "Bloc C", service: "Chirurgie" });
    const patient = await patients.create({
      recordNumber: "OPS-2",
      firstName: "Sam",
      lastName: "Patient",
      dateOfBirth: new Date("1990-01-01"),
      sex: "UNKNOWN",
      phone: "+15551234568",
      address: null,
      arrivalReason: "Test",
      urgencyLevel: 2,
      status: "WAITING",
      internalNotes: null,
    });
    const scheduledAt = new Date(Date.now() + 3 * 86_400_000);
    const item = await interventions.create(
      {
        patientId: patient.id,
        operatingRoomId: room.id,
        surgeon: "Dr Test",
        scheduledAt,
        durationMinutes: 45,
      },
      accounts.ADMIN.id,
    );
    const update = await request(app)
      .patch(`/api/interventions/${item.id}`)
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({ surgeon: "Dr Updated" });
    expect(update.status).toBe(200);
    const cancelled = await request(app)
      .delete(`/api/interventions/${item.id}`)
      .set("Authorization", authorization("MEDICAL"));
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.intervention.status).toBe("CANCELLED");
    const illegal = await request(app)
      .patch(`/api/interventions/${item.id}`)
      .set("Authorization", authorization("ADMIN"))
      .send({ status: "IN_PROGRESS" });
    expect(illegal.status).toBe(409);
    expect(illegal.body.error.code).toBe("INVALID_INTERVENTION_TRANSITION");
    expect(await interventions.history(item.id)).toHaveLength(3);
  });
});
