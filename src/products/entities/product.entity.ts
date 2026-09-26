export const ProductType = {
  FOOD: 'FOOD',
  BEVERAGE: 'BEVERAGE',
  HYGIENE: 'HYGIENE',
  CLEANING: 'CLEANING',
  STATIONERY: 'STATIONERY',
} as const;

export type ProductType = (typeof ProductType)[keyof typeof ProductType];

export type ProductProps = {
  id?: string;
  name: string;
  price: number;
  type: ProductType;
  deletedAt?: Date | null;
};

export class Product {
  public readonly id?: string;
  public name: string;
  public price: number;
  public type: ProductType;
  public deletedAt: Date | null;

  constructor(props: ProductProps) {
    this.id = props.id ?? undefined;
    this.name = props.name;
    this.price = props.price;
    this.type = props.type;
    this.deletedAt = props.deletedAt ?? null;
  }
}
