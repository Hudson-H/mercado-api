export type InventoryLotProps = {
  id?: string;
  productId: string;
  quantity: number;
  purchaseDate: Date;
  createdAt?: Date;
};

export class InventoryLot {
  public readonly id?: string;
  public productId: string;
  public quantity: number;
  public purchaseDate: Date;
  public createdAt?: Date;

  constructor(props: InventoryLotProps) {
    this.id = props.id ?? undefined;
    this.productId = props.productId;
    this.quantity = props.quantity;
    this.purchaseDate = props.purchaseDate;
    this.createdAt = props.createdAt ?? undefined;
  }
}
