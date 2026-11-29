import { Router, type RequestHandler } from "express";
import type { IcuController } from "../controllers/icu.controller";
import { requireRole } from "../middlewares/role.middleware";

const READ_ROLES = ["ADMIN", "MEDICAL", "ADMIN_STAFF", "SUPERVISOR"] as const;
const WRITE_ROLES = ["ADMIN", "ADMIN_STAFF", "MEDICAL"] as const;

export function createIcuRouter(controller: IcuController, authenticate: RequestHandler): Router {
  const router = Router();
  router.post("/stays", authenticate, requireRole(...WRITE_ROLES), controller.admit);
  router.get("/stays", authenticate, requireRole(...READ_ROLES), controller.list);
  router.patch("/stays/:id/condition", authenticate, requireRole(...WRITE_ROLES), controller.updateCondition);
  router.patch("/stays/:id/notes", authenticate, requireRole(...WRITE_ROLES), controller.updateNotes);
  router.post("/stays/:id/discharge", authenticate, requireRole(...WRITE_ROLES), controller.discharge);
  router.get("/stays/:id/history", authenticate, requireRole(...READ_ROLES), controller.history);
  return router;
}
