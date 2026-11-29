import { Router, type RequestHandler } from "express";
import type { InterventionController } from "../controllers/intervention.controller";
import { requireRole } from "../middlewares/role.middleware";

const READ_ROLES = ["ADMIN", "MEDICAL", "ADMIN_STAFF", "SUPERVISOR"] as const;
const WRITE_ROLES = ["ADMIN", "ADMIN_STAFF", "MEDICAL"] as const;

export function createInterventionRouter(
  controller: InterventionController,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.post(
    "/",
    authenticate,
    requireRole(...WRITE_ROLES),
    controller.create,
  );
  router.get("/", authenticate, requireRole(...READ_ROLES), controller.list);
  router.patch(
    "/:id",
    authenticate,
    requireRole(...WRITE_ROLES),
    controller.update,
  );
  router.delete(
    "/:id",
    authenticate,
    requireRole(...WRITE_ROLES),
    controller.cancel,
  );
  router.get(
    "/:id/history",
    authenticate,
    requireRole(...READ_ROLES),
    controller.history,
  );
  return router;
}
