export const MovementType = {
  ENTRY: 'ENTRY',
  ADJUSTMENT_IN: 'ADJUSTMENT_IN',
  ADJUSTMENT_OUT: 'ADJUSTMENT_OUT',
  SALE: 'SALE',
} as const;

export type MovementType = (typeof MovementType)[keyof typeof MovementType];

export type InventoryMovementProps = {
  id?: string;
  inventoryId: string;
  productId: string;
  userId: string;
  type: MovementType;
  quantity: number;
  reason?: string | null;
  saleItemId?: string | null;
  createdAt?: Date;
};

export class InventoryMovement {
  public readonly id?: string;
  public inventoryId: string;
  public productId: string;
  public userId: string;
  public type: MovementType;
  public quantity: number;
  public reason: string | null;
  public saleItemId: string | null;
  public createdAt?: Date;

  constructor(props: InventoryMovementProps) {
    this.id = props.id ?? undefined;
    this.inventoryId = props.inventoryId;
    this.productId = props.productId;
    this.userId = props.userId;
    this.type = props.type;
    this.quantity = props.quantity;
    this.reason = props.reason ?? null;
    this.saleItemId = props.saleItemId ?? null;
    this.createdAt = props.createdAt ?? undefined;
  }
}
