import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResult } from '../common/types/pagination.types';
import { Product } from './entities/product.entity';
import type { ProductRepository } from './repositories/products.repository';
import { PRODUCTS_REPOSITORY } from './repositories/products.repository.token';
import {
  ProductChanges,
  ProductFilters,
  ProductWithStock,
} from './types/product.types';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCTS_REPOSITORY)
    private productRepository: ProductRepository,
  ) {}

  async createProduct(product: Product): Promise<Product> {
    return await this.productRepository.createProduct(product);
  }

  async listProducts(
    take: number = 10,
    filters: ProductFilters = { includeInactive: false },
    cursor?: string,
  ): Promise<PaginatedResult<Product>> {
    const products = await this.productRepository.getManyProductsPaginated(
      take,
      filters,
      cursor,
    );

    const hasNextPage = products.length > take;

    const data = hasNextPage ? products.slice(0, take) : products;

    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].id! : null;

    return {
      data,
      nextCursor,
    };
  }

  async getProduct(id: string): Promise<ProductWithStock> {
    const product = await this.findProductOrFail(id);

    const stock = await this.productRepository.getOneProductStockById(id);

    return { ...product, stock };
  }

  async updateProduct(id: string, changes: ProductChanges): Promise<Product> {
    const product = await this.findProductOrFail(id);

    if (product.deletedAt) {
      throw new ConflictException(
        'Não é possível alterar um produto excluído.',
      );
    }

    const updatedProduct = new Product({
      id: product.id,
      name: changes.name ?? product.name,
      price: changes.price ?? product.price,
      type: changes.type ?? product.type,
      deletedAt: product.deletedAt,
    });

    return await this.productRepository.updateProduct(updatedProduct);
  }

  async deleteProduct(id: string): Promise<void> {
    const product = await this.findProductOrFail(id);

    if (product.deletedAt) {
      throw new ConflictException('O produto já foi excluído.');
    }

    await this.productRepository.deleteProduct(id, new Date());
  }

  private async findProductOrFail(id: string): Promise<Product> {
    const product = await this.productRepository.getOneProductById(id);

    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }

    return product;
  }
}
