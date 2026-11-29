import request from "supertest";
import { createApp } from "../../src/app";
import type { PharmacyItem } from "../../src/domain/entities/pharmacy-item.entity";
import { InMemoryPatientRepository } from "../support/in-memory-patient.repository";
import { InMemoryPharmacyItemRepository } from "../support/in-memory-pharmacy-item.repository";
import { InMemoryUserRepository } from "../support/in-memory-user.repository";
import { USER_ROLES, type User, type UserRole } from "../../src/domain/entities/user.entity";
import { JwtTokenService } from "../../src/infrastructure/auth/jwt.service";
import { ScryptPasswordHasher } from "../../src/infrastructure/auth/password.service";
import { InMemoryPharmacyStockMovementRepository } from "../support/in-memory-pharmacy-item.repository";

describe("pharmacy catalog HTTP API", () => {
  let users: InMemoryUserRepository;
  let items: InMemoryPharmacyItemRepository;
  let movements: InMemoryPharmacyStockMovementRepository;
  let tokens: JwtTokenService;
  let app: ReturnType<typeof createApp>;
  let accounts: Record<UserRole, User>;
  beforeEach(async () => {
    users = new InMemoryUserRepository(); items = new InMemoryPharmacyItemRepository();
    movements = new InMemoryPharmacyStockMovementRepository(items);
    tokens = new JwtTokenService({ secret: "pharmacy-catalog-e2e-secret-32-characters-minimum" });
    accounts = {} as Record<UserRole, User>;
    const passwordHash = "test-hash";
    for (const role of USER_ROLES) accounts[role] = await users.create({ email: `${role.toLowerCase()}-${role}@pharmacy.test`, passwordHash, firstName: "Test", lastName: role, role, isActive: true });
    app = createApp({ users, patients: new InMemoryPatientRepository(), pharmacyItems: items, pharmacyMovements: movements, passwordHasher: new ScryptPasswordHasher(), tokens });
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
const stockOutput = await request(app)
  .post("/api/pharmacy/items/movements")
  .set("Authorization", admin)
  .send({
    itemId: id,
    type: "OUT",
    quantity: 6,
    reason: "USAGE",
    comment: "Test stock output",
    occurredAt: "2026-11-20T10:00:00.000Z",
  });

expect(stockOutput.status).toBe(201);

expect(
  (
    await request(app)
      .get(`/api/pharmacy/items/${id}`)
      .set("Authorization", admin)
  ).body.item.quantity,
).toBe(0);
    expect((await request(app).patch(`/api/pharmacy/items/${id}/deactivate`).set("Authorization", admin).send({})).body.item.isActive).toBe(false);
    expect((await request(app).get("/api/pharmacy/items").set("Authorization", admin)).body.items).toHaveLength(0);
  });

  it("returns not found for unknown item ids", async () => {
    const response = await request(app).get("/api/pharmacy/items/missing").set("Authorization", authorization("ADMIN"));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("records and filters movements, requiring a reason for outputs", async () => {
    const created = await request(app).post("/api/pharmacy/items").set("Authorization", authorization("ADMIN")).send({ name: "Stock item", category: "CONSUMABLE", unit: "piece", quantity: 5, alertThreshold: 1 });
    const itemId = created.body.item.id;
    const invalid = await request(app).post("/api/pharmacy/items/movements").set("Authorization", authorization("ADMIN_STAFF")).send({ itemId, type: "OUT", quantity: 1, occurredAt: "2026-11-20T10:00:00.000Z" });
    expect(invalid.status).toBe(400);
    const output = await request(app).post("/api/pharmacy/items/movements").set("Authorization", authorization("ADMIN_STAFF")).send({ itemId, type: "OUT", quantity: 2, reason: "USAGE", comment: "Dose donnée", occurredAt: "2026-11-20T10:00:00.000Z" });
    expect(output.status).toBe(201);
    expect(output.body.movement.userId).toBe(accounts.ADMIN_STAFF.id);
    expect((await request(app).get(`/api/pharmacy/items/${itemId}/movements`).set("Authorization", authorization("MEDICAL"))).body.items).toHaveLength(1);
    expect((await request(app).get("/api/pharmacy/items/movements?type=OUT&itemId=" + itemId).set("Authorization", authorization("SUPERVISOR"))).body.items).toHaveLength(1);
    const insufficient = await request(app).post("/api/pharmacy/items/movements").set("Authorization", authorization("ADMIN")).send({ itemId, type: "OUT", quantity: 10, reason: "LOSS", occurredAt: "2026-11-20T11:00:00.000Z" });
    expect(insufficient.status).toBe(409);
    expect(insufficient.body.error.code).toBe("INSUFFICIENT_STOCK");
    expect((await request(app).get(`/api/pharmacy/items/${itemId}`).set("Authorization", authorization("ADMIN"))).body.item.quantity).toBe(3);
  });

  it("lists stock alerts sorted by priority and filterable by category/status", async () => {
    const admin = authorization("ADMIN");
    await request(app).post("/api/pharmacy/items").set("Authorization", admin).send({ name: "Available", category: "MEDICATION", unit: "box", quantity: 12, alertThreshold: 3 });
    const low = await request(app).post("/api/pharmacy/items").set("Authorization", admin).send({ name: "Bandages", category: "CONSUMABLE", unit: "pack", quantity: 2, alertThreshold: 5 });
    const out = await request(app).post("/api/pharmacy/items").set("Authorization", admin).send({ name: "Gloves", category: "CONSUMABLE", unit: "box", quantity: 0, alertThreshold: 4 });
    expect(low.status).toBe(201);
    expect(out.status).toBe(201);

    for (const role of USER_ROLES) {
      expect((await request(app).get("/api/pharmacy/items/alerts").set("Authorization", authorization(role))).status).toBe(200);
    }

    const alerts = await request(app).get("/api/pharmacy/items/alerts").set("Authorization", authorization("MEDICAL"));
    expect(alerts.status).toBe(200);
    expect(alerts.body.items.map((item: PharmacyItem) => item.name)).toEqual(["Gloves", "Bandages"]);

    const byCategory = await request(app).get("/api/pharmacy/items/alerts?category=CONSUMABLE").set("Authorization", admin);
    expect(byCategory.body.items).toHaveLength(2);

    const byStatus = await request(app).get("/api/pharmacy/items/alerts?stockStatus=OUT_OF_STOCK").set("Authorization", admin);
    expect(byStatus.body.items.map((item: PharmacyItem) => item.name)).toEqual(["Gloves"]);

    const inStock = await request(app).get("/api/pharmacy/items/alerts?stockStatus=IN_STOCK").set("Authorization", admin);
    expect(inStock.body.items.map((item: PharmacyItem) => item.name)).toEqual(["Available"]);

    const invalid = await request(app).get("/api/pharmacy/items/alerts?stockStatus=EMPTY").set("Authorization", admin);
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
  });
});
