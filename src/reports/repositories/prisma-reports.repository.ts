import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../prisma/generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ProductType } from '../../products/entities/product.entity';
import {
  ProductSalesTotals,
  ProductTypeSalesTotals,
  ReportGroupBy,
  ReportRange,
  SalesPeriodTotals,
  SalesTotals,
  SellerSalesTotals,
} from '../types/report.types';
import { ReportRepository } from './reports.repository';

type SalesPeriodRow = {
  period: Date;
  totalRevenue: Prisma.Decimal;
  salesCount: number;
};

type ProductTypeRow = {
  type: ProductType;
  quantity: number;
  totalRevenue: Prisma.Decimal;
};

@Injectable()
export class PrismaReportsRepository implements ReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getSalesTotals(range: ReportRange): Promise<SalesTotals> {
    const result = await this.prisma.sales.aggregate({
      where: { date: range },
      _count: { _all: true },
      _sum: { totalSalePrice: true },
    });

    return {
      totalRevenue: result._sum.totalSalePrice?.toNumber() ?? 0,
      salesCount: result._count._all,
    };
  }

  async getManySalesTotalsByPeriod(
    range: ReportRange,
    groupBy: ReportGroupBy,
  ): Promise<SalesPeriodTotals[] | []> {
    const rows = await this.prisma.$queryRaw<SalesPeriodRow[]>`
      SELECT date_trunc(${groupBy}, "date") AS "period",
             SUM("totalSalePrice") AS "totalRevenue",
             COUNT(*)::int AS "salesCount"
      FROM "sales"
      WHERE "date" >= ${range.gte}::timestamp
        AND "date" < ${range.lt}::timestamp
      GROUP BY 1
      ORDER BY 1
    `;

    return rows.map((row) => ({
      period: row.period,
      totalRevenue: row.totalRevenue.toNumber(),
      salesCount: row.salesCount,
    }));
  }

  async getManyProductSalesTotals(
    range: ReportRange,
    type?: ProductType,
  ): Promise<ProductSalesTotals[] | []> {
    const totals = await this.prisma.saleItems.groupBy({
      by: ['productId'],
      where: {
        sale: { date: range },
        product: type ? { type } : undefined,
      },
      _sum: { quantity: true, totalSalePrice: true },
    });

    const products = await this.prisma.products.findMany({
      where: { id: { in: totals.map((total) => total.productId) } },
      select: { id: true, name: true, type: true },
    });

    return totals.map((total) => {
      const product = products.find(({ id }) => id === total.productId)!;

      return {
        productId: total.productId,
        name: product.name,
        type: product.type,
        quantity: total._sum.quantity ?? 0,
        totalRevenue: total._sum.totalSalePrice?.toNumber() ?? 0,
      };
    });
  }

  async getManyProductTypeSalesTotals(
    range: ReportRange,
  ): Promise<ProductTypeSalesTotals[] | []> {
    const rows = await this.prisma.$queryRaw<ProductTypeRow[]>`
      SELECT p."type" AS "type",
             SUM(si."quantity")::int AS "quantity",
             SUM(si."totalSalePrice") AS "totalRevenue"
      FROM "sale_items" si
      JOIN "sales" s ON s."id" = si."saleId"
      JOIN "products" p ON p."id" = si."productId"
      WHERE s."date" >= ${range.gte}::timestamp
        AND s."date" < ${range.lt}::timestamp
      GROUP BY p."type"
    `;

    return rows.map((row) => ({
      type: row.type,
      quantity: row.quantity,
      totalRevenue: row.totalRevenue.toNumber(),
    }));
  }

  async getManySellerSalesTotals(
    range: ReportRange,
  ): Promise<SellerSalesTotals[] | []> {
    const totals = await this.prisma.sales.groupBy({
      by: ['userId'],
      where: { date: range },
      _count: { _all: true },
      _sum: { totalSalePrice: true },
    });

    const users = await this.prisma.users.findMany({
      where: { id: { in: totals.map((total) => total.userId) } },
      select: { id: true, username: true, deletedAt: true },
    });

    return totals.map((total) => {
      const user = users.find(({ id }) => id === total.userId)!;

      return {
        userId: total.userId,
        username: user.username,
        deletedAt: user.deletedAt,
        salesCount: total._count._all,
        totalRevenue: total._sum.totalSalePrice?.toNumber() ?? 0,
      };
    });
  }
}
