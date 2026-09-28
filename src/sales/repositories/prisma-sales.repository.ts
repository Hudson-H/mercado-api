import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../prisma/generated/prisma/client';
import { InsufficientLotQuantityError } from '../../inventory/entities/insufficient-lot-quantity.error';
import { PrismaService } from '../../prisma/prisma.service';
import { SaleItem } from '../entities/sale-item.entity';
import { Sale } from '../entities/sale.entity';
import { SaleItemWithdrawal, SaleQueryFilters } from '../types/sale.types';
import { SaleRepository } from './sales.repository';

const saleWithItems = {
  saleItems: {
    include: { product: { select: { name: true } } },
  },
} satisfies Prisma.SalesInclude;

type PrismaSaleWithItems = Prisma.SalesGetPayload<{
  include: typeof saleWithItems;
}>;

@Injectable()
export class PrismaSalesRepository implements SaleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOneSaleById(id: string): Promise<Sale | null> {
    const sale = await this.prisma.sales.findUnique({
      where: { id },
      include: saleWithItems,
    });

    return sale ? this.toEntity(sale) : null;
  }

  async getManySalesPaginated(
    take: number,
    filters: SaleQueryFilters,
    cursor?: string,
  ): Promise<Sale[] | []> {
    const sales = await this.prisma.sales.findMany({
      take: take + 1,
      skip: cursor ? 1 : undefined,
      cursor: cursor ? { id: cursor } : undefined,
      where: {
        userId: filters.sellerId,
        date: filters.period,
      },
      include: saleWithItems,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
    });

    return sales.map((sale) => this.toEntity(sale));
  }

  async createSale(
    sale: Sale,
    withdrawals: SaleItemWithdrawal[],
  ): Promise<Sale> {
    return await this.prisma.$transaction(async (tx) => {
      const createdSale = await tx.sales.create({
        data: {
          userId: sale.userId,
          totalSalePrice: sale.totalSalePrice,
          saleItems: {
            create: sale.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalSalePrice: item.totalSalePrice,
            })),
          },
        },
        include: saleWithItems,
      });

      for (const saleItem of createdSale.saleItems) {
        const lots =
          withdrawals.find(
            (withdrawal) => withdrawal.productId === saleItem.productId,
          )?.lots ?? [];

        for (const lot of lots) {
          const { count } = await tx.inventory.updateMany({
            where: { id: lot.inventoryId, quantity: { gte: lot.quantity } },
            data: { quantity: { decrement: lot.quantity } },
          });

          if (count === 0) {
            throw new InsufficientLotQuantityError(lot.inventoryId);
          }

          await tx.inventoryMovements.create({
            data: {
              inventoryId: lot.inventoryId,
              productId: saleItem.productId,
              userId: createdSale.userId,
              saleItemId: saleItem.id,
              type: 'SALE',
              quantity: lot.quantity,
            },
          });
        }
      }

      return this.toEntity(createdSale);
    });
  }

  private toEntity(sale: PrismaSaleWithItems): Sale {
    return new Sale({
      id: sale.id,
      userId: sale.userId,
      date: sale.date,
      totalSalePrice: sale.totalSalePrice.toNumber(),
      items: sale.saleItems.map(
        (item) =>
          new SaleItem({
            id: item.id,
            saleId: item.saleId,
            productId: item.productId,
            productName: item.product.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toNumber(),
            totalSalePrice: item.totalSalePrice.toNumber(),
          }),
      ),
    });
  }
}
