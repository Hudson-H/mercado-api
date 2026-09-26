import { Product, ProductType } from '../entities/product.entity';

export type ProductFilters = {
  type?: ProductType;
  name?: string;
  includeInactive: boolean;
};

export type ProductChanges = Partial<Pick<Product, 'name' | 'price' | 'type'>>;

export type ProductWithStock = Product & { stock: number };
