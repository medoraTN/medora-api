import { randomUUID } from "node:crypto";
import type { Express } from "express";
import request from "supertest";
import { createApp } from "../../src/app";
import { USER_ROLES, type User, type UserRole } from "../../src/domain/entities/user.entity";
import { JwtTokenService } from "../../src/infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "../../src/infrastructure/auth/password.service";
import { InMemoryExamRequestRepository } from "../support/in-memory-exam-request.repository";
import { InMemoryPatientRepository } from "../support/in-memory-patient.repository";
import { InMemoryUserRepository } from "../support/in-memory-user.repository";

const users = new InMemoryUserRepository();
const patients = new InMemoryPatientRepository();
const examRequests = new InMemoryExamRequestRepository();
const tokens = new JwtTokenService({ secret: "exam-e2e-secret-that-is-at-least-32-characters-long" });
const accounts = {} as Record<UserRole, User>;
let app: Express;

function authorization(role: UserRole) {
  return `Bearer ${tokens.issue({ userId: accounts[role].id, role })}`;
}

async function createPatient() {
  const id = randomUUID();
  const response = await request(app).post("/api/patients")
    .set("Authorization", authorization("ADMIN"))
    .send({
      recordNumber: `EX-${id}`,
      firstName: "Casey",
      lastName: "Exam",
      dateOfBirth: "1990-05-17",
      phone: `+1555${id.replace(/\D/g, "").slice(0, 10)}`,
      arrivalReason: "Test",
      urgencyLevel: 2,
    });
  expect(response.status).toBe(201);
  return response.body.patient as { id: string };
}

async function createExam(role: UserRole = "MEDICAL", overrides: Record<string, unknown> = {}) {
  const patient = await createPatient();
  const response = await request(app).post("/api/exams")
    .set("Authorization", authorization(role))
    .send({
      patientId: patient.id,
      type: "BIOLOGY",
      description: "NFS",
      priority: "ROUTINE",
      ...overrides,
    });
  return { response, patient };
}

beforeEach(async () => {
  for (const role of USER_ROLES) {
    accounts[role] = await users.create({
      email: `${role.toLowerCase()}-${randomUUID()}@exams.test`,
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
    examRequests,
    passwordHasher: new ScryptPasswordHasher(),
    tokens,
  });
});

describe("exam request endpoints", () => {
  it.each(["ADMIN", "ADMIN_STAFF", "MEDICAL"] as const)("allows %s to create an exam request", async (role) => {
    const { response } = await createExam(role);
    expect(response.status).toBe(201);
    expect(response.body.examRequest).toMatchObject({
      type: "BIOLOGY",
      status: "REQUESTED",
      priority: "ROUTINE",
      createdById: accounts[role].id,
    });
  });

  it("rejects an unknown patient and invalid type", async () => {
    const unknownPatient = await request(app).post("/api/exams")
      .set("Authorization", authorization("MEDICAL"))
      .send({ patientId: "missing", type: "BIOLOGY", description: "NFS" });
    expect(unknownPatient.status).toBe(404);
    expect(unknownPatient.body.error.code).toBe("NOT_FOUND");

    const patient = await createPatient();
    const invalid = await request(app).post("/api/exams")
      .set("Authorization", authorization("MEDICAL"))
      .send({ patientId: patient.id, type: "INVALID", description: "NFS" });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("lists exams by bucket, opens detail, and accepts result comments", async () => {
    const { response: created, patient } = await createExam();
    const id = created.body.examRequest.id as string;
    examRequests.registerAuthor({
      id: accounts.MEDICAL.id,
      firstName: "Test",
      lastName: "MEDICAL",
    });

    await request(app).post(`/api/exams/${id}/result`)
      .set("Authorization", authorization("MEDICAL"))
      .send({ resultNote: "Résultat normal" })
      .expect(200);

    const available = await request(app).get("/api/exams")
      .query({ bucket: "available" })
      .set("Authorization", authorization("SUPERVISOR"));
    expect(available.status).toBe(200);
    expect(available.body.items).toEqual([expect.objectContaining({ id })]);

    const detail = await request(app).get(`/api/exams/${id}`)
      .set("Authorization", authorization("SUPERVISOR"));
    expect(detail.status).toBe(200);
    expect(detail.body.examRequest).toMatchObject({
      id,
      status: "RESULT_AVAILABLE",
      resultNote: "Résultat normal",
      comments: [],
    });

    const comment = await request(app).post(`/api/exams/${id}/comments`)
      .set("Authorization", authorization("MEDICAL"))
      .send({ content: "À revoir demain" });
    expect(comment.status).toBe(201);
    expect(comment.body.comment).toMatchObject({ content: "À revoir demain" });

    const history = await request(app).get(`/api/exams/patient/${patient.id}`)
      .set("Authorization", authorization("SUPERVISOR"));
    expect(history.status).toBe(200);
    expect(history.body.items).toEqual([expect.objectContaining({ id, status: "RESULT_AVAILABLE" })]);

    const missing = await request(app).get("/api/exams/patient/missing")
      .set("Authorization", authorization("SUPERVISOR"));
    expect(missing.status).toBe(404);
  });

  it("updates status transitions and soft-cancels", async () => {
    const { response: created } = await createExam();
    const id = created.body.examRequest.id as string;

    const scheduled = await request(app).patch(`/api/exams/${id}`)
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({ status: "SCHEDULED", scheduledAt: "2030-02-01T09:00:00.000Z" });
    expect(scheduled.status).toBe(200);
    expect(scheduled.body.examRequest).toMatchObject({ status: "SCHEDULED" });

    const invalid = await request(app).patch(`/api/exams/${id}`)
      .set("Authorization", authorization("ADMIN_STAFF"))
      .send({ status: "REQUESTED" });
    expect(invalid.status).toBe(409);
    expect(invalid.body.error.code).toBe("INVALID_EXAM_TRANSITION");

    const cancelled = await request(app).delete(`/api/exams/${id}`)
      .set("Authorization", authorization("ADMIN_STAFF"));
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.examRequest.status).toBe("CANCELLED");
  });

  it("forbids SUPERVISOR writes and requires authentication", async () => {
    const patient = await createPatient();
    const forbidden = await request(app).post("/api/exams")
      .set("Authorization", authorization("SUPERVISOR"))
      .send({ patientId: patient.id, type: "OTHER", description: "Test" });
    expect(forbidden.status).toBe(403);

    const unauthenticated = await request(app).get("/api/exams");
    expect(unauthenticated.status).toBe(401);
  });
});
