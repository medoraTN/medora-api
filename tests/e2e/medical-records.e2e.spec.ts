import { randomUUID } from "node:crypto";
import type { Express } from "express";
import request from "supertest";
import { createApp } from "../../src/app";
import { USER_ROLES, type User, type UserRole } from "../../src/domain/entities/user.entity";
import { JwtTokenService } from "../../src/infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "../../src/infrastructure/auth/password.service";
import { InMemoryMedicalRecordRepository } from "../support/in-memory-medical-record.repository";
import { InMemoryPatientRepository } from "../support/in-memory-patient.repository";
import { InMemoryUserRepository } from "../support/in-memory-user.repository";

const users = new InMemoryUserRepository();
const patients = new InMemoryPatientRepository();
const medicalRecords = new InMemoryMedicalRecordRepository();
const tokens = new JwtTokenService({
  secret: "medical-record-e2e-secret-that-is-at-least-32-characters",
});
const accounts = {} as Record<UserRole, User>;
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
      recordNumber: `MR-${id}`,
      firstName: "Nora",
      lastName: "Record",
      dateOfBirth: "1990-05-17",
      phone: `+1555${id.replace(/\D/g, "").slice(0, 10)}`,
      arrivalReason: "Douleur thoracique",
      urgencyLevel: 2,
    });
  expect(response.status).toBe(201);
  return response.body.patient as { id: string };
}

beforeEach(async () => {
  for (const role of USER_ROLES) {
    accounts[role] = await users.create({
      email: `${role.toLowerCase()}-${randomUUID()}@medical-record.test`,
      passwordHash: "test-hash",
      firstName: "Test",
      lastName: role,
      role,
      isActive: true,
    });
    medicalRecords.registerAuthor({
      id: accounts[role].id,
      firstName: "Test",
      lastName: role,
    });
  }
  app = createApp({
    users,
    patients,
    medicalRecords,
    passwordHasher: new ScryptPasswordHasher(),
    tokens,
  });
});

describe("medical record endpoints", () => {
  it("auto-creates and returns a medical record for MEDICAL", async () => {
    const patient = await createPatient();
    const response = await request(app)
      .get(`/api/patients/${patient.id}/medical-record`)
      .set("Authorization", authorization("MEDICAL"));
    expect(response.status).toBe(200);
    expect(response.body.medicalRecord).toMatchObject({
      patientId: patient.id,
      admissionReason: "Douleur thoracique",
      notes: [],
    });
  });

  it("updates the fiche and appends a clinical note", async () => {
    const patient = await createPatient();
    const updated = await request(app)
      .patch(`/api/patients/${patient.id}/medical-record`)
      .set("Authorization", authorization("MEDICAL"))
      .send({ allergies: "Pénicilline", diagnosis: "Suspicion angor" });
    expect(updated.status).toBe(200);
    expect(updated.body.medicalRecord).toMatchObject({
      allergies: "Pénicilline",
      diagnosis: "Suspicion angor",
    });

    const note = await request(app)
      .post(`/api/patients/${patient.id}/medical-record/notes`)
      .set("Authorization", authorization("MEDICAL"))
      .send({ content: "ECG normal" });
    expect(note.status).toBe(201);
    expect(note.body.note).toMatchObject({
      content: "ECG normal",
      authorId: accounts.MEDICAL.id,
    });

    const fetched = await request(app)
      .get(`/api/patients/${patient.id}/medical-record`)
      .set("Authorization", authorization("SUPERVISOR"));
    expect(fetched.status).toBe(200);
    expect(fetched.body.medicalRecord.notes).toEqual([
      expect.objectContaining({ content: "ECG normal" }),
    ]);
  });

  it("forbids ADMIN_STAFF and rejects empty notes", async () => {
    const patient = await createPatient();
    const forbidden = await request(app)
      .get(`/api/patients/${patient.id}/medical-record`)
      .set("Authorization", authorization("ADMIN_STAFF"));
    expect(forbidden.status).toBe(403);

    const empty = await request(app)
      .post(`/api/patients/${patient.id}/medical-record/notes`)
      .set("Authorization", authorization("MEDICAL"))
      .send({ content: "" });
    expect(empty.status).toBe(400);
  });
});
