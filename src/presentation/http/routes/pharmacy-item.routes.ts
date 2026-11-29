import { Router, type RequestHandler } from "express";
import type { PharmacyItemController } from "../controllers/pharmacy-item.controller";
import type { PharmacyStockMovementController } from "../controllers/pharmacy-stock-movement.controller";
import { requireRole } from "../middlewares/role.middleware";

const READ_ROLES = ["ADMIN", "MEDICAL", "ADMIN_STAFF", "SUPERVISOR"] as const;
const WRITE_ROLES = ["ADMIN", "ADMIN_STAFF"] as const;

export function createPharmacyItemRouter(controller: PharmacyItemController, movements: PharmacyStockMovementController, authenticate: RequestHandler): Router {
  const router = Router();
  router.post("/", authenticate, requireRole(...WRITE_ROLES), controller.create);
  router.get("/", authenticate, requireRole(...READ_ROLES), controller.list);
  router.get("/alerts", authenticate, requireRole(...READ_ROLES), controller.alerts);
  router.post("/movements", authenticate, requireRole(...WRITE_ROLES), movements.create);
  router.get("/movements", authenticate, requireRole(...READ_ROLES), movements.list);
  router.get("/:id/movements", authenticate, requireRole(...READ_ROLES), movements.listForItem);
  router.patch("/:id/deactivate", authenticate, requireRole(...WRITE_ROLES), controller.deactivate);
  router.get("/:id", authenticate, requireRole(...READ_ROLES), controller.get);
  router.patch("/:id", authenticate, requireRole(...WRITE_ROLES), controller.update);
  return router;
}
