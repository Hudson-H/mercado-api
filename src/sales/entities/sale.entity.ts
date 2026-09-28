import { SaleItem } from './sale-item.entity';

export type SaleProps = {
  id?: string;
  userId: string;
  date?: Date;
  totalSalePrice: number;
  items: SaleItem[];
};

export class Sale {
  public readonly id?: string;
  public userId: string;
  public date?: Date;
  public totalSalePrice: number;
  public items: SaleItem[];

  constructor(props: SaleProps) {
    this.id = props.id ?? undefined;
    this.userId = props.userId;
    this.date = props.date ?? undefined;
    this.totalSalePrice = props.totalSalePrice;
    this.items = props.items;
  }
}
