import { Router, type RequestHandler } from "express";
import type { TrackingController } from "../controllers/tracking.controller";
import { requireRole } from "../middlewares/role.middleware";

const READ_ROLES = ["ADMIN", "MEDICAL", "ADMIN_STAFF", "SUPERVISOR"] as const;

export function createTrackingRouter(controller: TrackingController, authenticate: RequestHandler): Router {
  const router = Router();
  router.get("/", authenticate, requireRole(...READ_ROLES), controller.list);
  return router;
}
