import {
  InventoryMovement,
  MovementType,
} from '../entities/inventory-movement.entity';

export type WithdrawalPlanItem = {
  inventoryId: string;
  quantity: number;
};

export type AdjustmentDirection = 'IN' | 'OUT';

export type InventoryAdjustment = Pick<
  InventoryMovement,
  'productId' | 'quantity'
> & {
  direction: AdjustmentDirection;
  reason: string;
  inventoryId?: string;
};

export type ProductStock = {
  productId: string;
  name: string;
  stock: number;
};

export type MovementFilters = {
  productId?: string;
  type?: MovementType;
};
