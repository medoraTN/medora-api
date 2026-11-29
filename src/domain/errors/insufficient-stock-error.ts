import { ConflictError } from "./conflict-error";

export class InsufficientStockError extends ConflictError {
  constructor() {
    super("La quantité demandée dépasse le stock disponible.", "INSUFFICIENT_STOCK");
  }
}
