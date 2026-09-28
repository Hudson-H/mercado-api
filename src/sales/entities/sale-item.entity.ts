export type SaleItemProps = {
  id?: string;
  saleId?: string;
  productId: string;
  productName?: string | null;
  quantity: number;
  unitPrice: number;
  totalSalePrice: number;
};

export class SaleItem {
  public readonly id?: string;
  public saleId?: string;
  public productId: string;
  public productName: string | null;
  public quantity: number;
  public unitPrice: number;
  public totalSalePrice: number;

  constructor(props: SaleItemProps) {
    this.id = props.id ?? undefined;
    this.saleId = props.saleId ?? undefined;
    this.productId = props.productId;
    this.productName = props.productName ?? null;
    this.quantity = props.quantity;
    this.unitPrice = props.unitPrice;
    this.totalSalePrice = props.totalSalePrice;
  }
}
