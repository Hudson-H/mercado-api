import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Product } from '../entities/product.entity';
import { ProductFilters } from '../types/product.types';
import { ProductRepository } from './products.repository';

@Injectable()
export class PrismaProductsRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOneProductById(id: string): Promise<Product | null> {
    return await this.prisma.products.findUnique({
      where: { id },
    });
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
    return await this.prisma.products.findMany({
      take: take + 1,
      skip: cursor ? 1 : undefined,
      cursor: cursor ? { id: cursor } : undefined,
      where: {
        deletedAt: filters.includeInactive ? undefined : null,
        type: filters.type,
        name: filters.name
          ? { contains: filters.name, mode: 'insensitive' }
          : undefined,
      },
    });
  }

  async createProduct(product: Product): Promise<Product> {
    return await this.prisma.products.create({
      data: {
        name: product.name,
        price: product.price,
        type: product.type,
      },
    });
  }

  async updateProduct(product: Product): Promise<Product> {
    return await this.prisma.products.update({
      where: { id: product.id },
      data: {
        name: product.name,
        price: product.price,
        type: product.type,
      },
    });
  }

  async deleteProduct(id: string, deletedAt: Date): Promise<void> {
    await this.prisma.products.update({
      where: { id },
      data: { deletedAt },
    });
  }
}
