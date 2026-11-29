import request from "supertest";
import { createApp } from "../../src/app";
import type { PharmacyItem } from "../../src/domain/entities/pharmacy-item.entity";
import { InMemoryPatientRepository } from "../support/in-memory-patient.repository";
import { InMemoryPharmacyItemRepository } from "../support/in-memory-pharmacy-item.repository";
import { InMemoryUserRepository } from "../support/in-memory-user.repository";
import { USER_ROLES, type User, type UserRole } from "../../src/domain/entities/user.entity";
import { JwtTokenService } from "../../src/infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "../../src/infrastructure/auth/password.service";

describe("pharmacy catalog HTTP API", () => {
  let users: InMemoryUserRepository;
  let items: InMemoryPharmacyItemRepository;
  let tokens: JwtTokenService;
  let app: ReturnType<typeof createApp>;
  let accounts: Record<UserRole, User>;
  beforeEach(async () => {
    users = new InMemoryUserRepository(); items = new InMemoryPharmacyItemRepository();
    tokens = new JwtTokenService({ secret: "pharmacy-catalog-e2e-secret-32-characters-minimum" });
    accounts = {} as Record<UserRole, User>;
    const passwordHash = "test-hash";
    for (const role of USER_ROLES) accounts[role] = await users.create({ email: `${role.toLowerCase()}-${role}@pharmacy.test`, passwordHash, firstName: "Test", lastName: role, role, isActive: true });
    app = createApp({ users, patients: new InMemoryPatientRepository(), pharmacyItems: items, passwordHasher: new ScryptPasswordHasher(), tokens });
  });

  const authorization = (role: UserRole) => `Bearer ${tokens.issue({ userId: accounts[role].id, role })}`;

  it("allows all roles to read and only ADMIN and ADMIN_STAFF to mutate", async () => {
    for (const role of USER_ROLES) expect((await request(app).get("/api/pharmacy/items").set("Authorization", authorization(role))).status).toBe(200);
    for (const role of ["MEDICAL", "SUPERVISOR"] as const) {
      expect((await request(app).post("/api/pharmacy/items").set("Authorization", authorization(role)).send({})).status).toBe(403);
      expect((await request(app).patch("/api/pharmacy/items/not-real").set("Authorization", authorization(role)).send({ quantity: 1 })).status).toBe(403);
      expect((await request(app).patch("/api/pharmacy/items/not-real/deactivate").set("Authorization", authorization(role)).send({})).status).toBe(403);
    }
    for (const role of ["ADMIN", "ADMIN_STAFF"] as const) {
      const created = await request(app).post("/api/pharmacy/items").set("Authorization", authorization(role)).send({ name: `${role} item`, category: "EQUIPMENT", unit: "piece", quantity: 1, alertThreshold: 1 });
      expect(created.status).toBe(201);
    }
  });

  it("validates, creates, searches, updates and deactivates items", async () => {
    const admin = authorization("ADMIN");
    const invalid = await request(app).post("/api/pharmacy/items").set("Authorization", admin).send({ name: "", category: "DRUG", unit: "box", quantity: -1, alertThreshold: 0 });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    const created = await request(app).post("/api/pharmacy/items").set("Authorization", admin).send({ name: "Paracetamol", category: "MEDICATION", unit: "box", quantity: 6, alertThreshold: 2 });
    expect(created.status).toBe(201);
    const id = (created.body.item as PharmacyItem).id;
    expect((await request(app).get("/api/pharmacy/items?search=para&category=MEDICATION").set("Authorization", admin)).body.items).toHaveLength(1);
    expect((await request(app).patch(`/api/pharmacy/items/${id}`).set("Authorization", admin).send({ quantity: 0 })).body.item.quantity).toBe(0);
    expect((await request(app).patch(`/api/pharmacy/items/${id}/deactivate`).set("Authorization", admin).send({})).body.item.isActive).toBe(false);
    expect((await request(app).get("/api/pharmacy/items").set("Authorization", admin)).body.items).toHaveLength(0);
  });

  it("returns not found for unknown item ids", async () => {
    const response = await request(app).get("/api/pharmacy/items/missing").set("Authorization", authorization("ADMIN"));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
