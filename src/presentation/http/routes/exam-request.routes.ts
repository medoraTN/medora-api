import { Router, type RequestHandler } from "express";
import type { ExamRequestController } from "../controllers/exam-request.controller";
import { requireRole } from "../middlewares/role.middleware";

const READ_ROLES = ["ADMIN", "MEDICAL", "ADMIN_STAFF", "SUPERVISOR"] as const;
const WRITE_ROLES = ["ADMIN", "ADMIN_STAFF", "MEDICAL"] as const;
const COMMENT_ROLES = ["ADMIN", "MEDICAL", "SUPERVISOR"] as const;

export function createExamRequestRouter(
  controller: ExamRequestController,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.post("/", authenticate, requireRole(...WRITE_ROLES), controller.create);
  router.get("/", authenticate, requireRole(...READ_ROLES), controller.list);
  router.get("/patient/:patientId", authenticate, requireRole(...READ_ROLES), controller.listByPatient);
  router.get("/:id", authenticate, requireRole(...READ_ROLES), controller.getById);
  router.patch("/:id", authenticate, requireRole(...WRITE_ROLES), controller.update);
  router.post("/:id/result", authenticate, requireRole(...WRITE_ROLES), controller.markResult);
  router.post("/:id/comments", authenticate, requireRole(...COMMENT_ROLES), controller.addComment);
  router.delete("/:id", authenticate, requireRole(...WRITE_ROLES), controller.cancel);
  return router;
}
