import { InventoryLot } from '../entities/inventory-lot.entity';
import { InventoryMovement } from '../entities/inventory-movement.entity';
import { MovementFilters, ProductStock } from '../types/inventory.types';

export interface InventoryRepository {
  getOneInventoryLotById(id: string): Promise<InventoryLot | null>;

  getManyInventoryLotsByProductId(
    productId: string,
  ): Promise<InventoryLot[] | []>;

  getManyAvailableInventoryLotsByProductId(
    productId: string,
  ): Promise<InventoryLot[] | []>;

  getManyProductStocksPaginated(
    take: number,
    cursor?: string,
  ): Promise<ProductStock[] | []>;

  getManyInventoryMovementsPaginated(
    take: number,
    filters: MovementFilters,
    cursor?: string,
  ): Promise<InventoryMovement[] | []>;

  createInventoryLot(lot: InventoryLot, userId: string): Promise<InventoryLot>;

  createInventoryMovements(
    movements: InventoryMovement[],
  ): Promise<InventoryMovement[]>;
}
