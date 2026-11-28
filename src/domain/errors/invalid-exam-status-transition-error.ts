import { ConflictError } from "./conflict-error";

export class InvalidExamStatusTransitionError extends ConflictError {
  constructor(from: string, to: string) {
    super(`Transition de statut d’examen impossible : ${from} → ${to}.`, "INVALID_EXAM_TRANSITION");
  }
}
