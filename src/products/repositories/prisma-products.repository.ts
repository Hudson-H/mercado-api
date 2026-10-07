import { Injectable } from '@nestjs/common';
import { Products as PrismaProduct } from '../../../prisma/generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Product } from '../entities/product.entity';
import { ProductFilters } from '../types/product.types';
import { ProductRepository } from './products.repository';

@Injectable()
export class PrismaProductsRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOneProductById(id: string): Promise<Product | null> {
    const product = await this.prisma.products.findUnique({
      where: { id },
    });

    return product ? this.toEntity(product) : null;
  }

  async getOneProductStockById(id: string): Promise<number> {
    const result = await this.prisma.inventory.aggregate({
      where: { productId: id },
      _sum: { quantity: true },
    });

    return result._sum.quantity ?? 0;
  }

  async getManyProductsPaginated(
    take: number,
    filters: ProductFilters,
    cursor?: string,
  ): Promise<Product[] | []> {
    const products = await this.prisma.products.findMany({
      take: take + 1,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      where: {
        id: cursor ? { not: cursor } : undefined,
        deletedAt: filters.includeInactive ? undefined : null,
        type: filters.type,
        name: filters.name
          ? { contains: filters.name, mode: 'insensitive' }
          : undefined,
      },
    });

    return products.map((product) => this.toEntity(product));
  }

  async createProduct(product: Product): Promise<Product> {
    const createdProduct = await this.prisma.products.create({
      data: {
        name: product.name,
        price: product.price,
        type: product.type,
      },
    });

    return this.toEntity(createdProduct);
  }

  async updateProduct(product: Product): Promise<Product> {
    const updatedProduct = await this.prisma.products.update({
      where: { id: product.id },
      data: {
        name: product.name,
        price: product.price,
        type: product.type,
      },
    });

    return this.toEntity(updatedProduct);
  }

  async deleteProduct(id: string, deletedAt: Date): Promise<void> {
    await this.prisma.products.update({
      where: { id },
      data: { deletedAt },
    });
  }

  private toEntity(product: PrismaProduct): Product {
    return new Product({
      id: product.id,
      name: product.name,
      price: product.price.toNumber(),
      type: product.type,
      deletedAt: product.deletedAt,
    });
  }
}
