import { ConflictError } from "./conflict-error";

export class InvalidInterventionTransitionError extends ConflictError {
  constructor() {
    super(
      "Cette transition de statut d’intervention n’est pas autorisée.",
      "INVALID_INTERVENTION_TRANSITION",
    );
    this.name = "InvalidInterventionTransitionError";
  }
}
