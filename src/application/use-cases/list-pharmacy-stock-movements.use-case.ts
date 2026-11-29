import type { PharmacyStockMovementQuery, PharmacyStockMovementRepository } from "../../domain/repositories/pharmacy-stock-movement.repository";

export class ListPharmacyStockMovementsUseCase {
  constructor(private readonly movements: PharmacyStockMovementRepository) {}
  execute(query: PharmacyStockMovementQuery = {}) { return this.movements.list(query); }
}
