import { Router, type RequestHandler } from "express";
import type { MedicalRecordController } from "../controllers/medical-record.controller";
import { requireRole } from "../middlewares/role.middleware";

const READ_ROLES = ["ADMIN", "MEDICAL", "SUPERVISOR"] as const;
const WRITE_ROLES = ["ADMIN", "MEDICAL"] as const;

export function createMedicalRecordRouter(
  controller: MedicalRecordController,
  authenticate: RequestHandler,
): Router {
  const router = Router({ mergeParams: true });
  router.get("/", authenticate, requireRole(...READ_ROLES), controller.get);
  router.patch("/", authenticate, requireRole(...WRITE_ROLES), controller.update);
  router.post("/notes", authenticate, requireRole(...WRITE_ROLES), controller.addNote);
  return router;
}
