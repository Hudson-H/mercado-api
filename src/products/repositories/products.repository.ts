import { Product } from '../entities/product.entity';
import { ProductFilters } from '../types/product.types';

export interface ProductRepository {
  getOneProductById(id: string): Promise<Product | null>;

  getOneProductStockById(id: string): Promise<number>;

  getManyProductsPaginated(
    take: number,
    filters: ProductFilters,
    cursor?: string,
  ): Promise<Product[] | []>;

  createProduct(product: Product): Promise<Product>;

  updateProduct(product: Product): Promise<Product>;

  deleteProduct(id: string, deletedAt: Date): Promise<void>;
}
