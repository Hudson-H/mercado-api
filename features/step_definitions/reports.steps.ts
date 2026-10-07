import { DataTable, Given, Then, When, World } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { ProductType } from '../../src/products/entities/product.entity';
import { ReportPeriod } from '../../src/reports/entities/report-period.entity';
import type { ReportRepository } from '../../src/reports/repositories/reports.repository';
import { ReportsService } from '../../src/reports/reports.service';
import type {
  ProductSalesTotals,
  SalesSummary,
  SalesTotals,
  SellerSalesReport,
  SellerSalesTotals,
} from '../../src/reports/types/report.types';
import { captureError } from '../support/capture-error';
import { userId } from '../support/in-memory-users';

const SEPTEMBER = new ReportPeriod({
  from: new Date('2026-09-01'),
  to: new Date('2026-09-30'),
});

interface ReportsWorld extends World {
  totals?: SalesTotals;
  productTotals: ProductSalesTotals[];
  sellerTotals: SellerSalesTotals[];
  summary?: SalesSummary;
  sellerReport?: SellerSalesReport[];
  ranking?: string[];
  error?: unknown;
}

function buildService(world: ReportsWorld): ReportsService {
  const repository: ReportRepository = {
    getSalesTotals: () =>
      Promise.resolve(world.totals ?? { totalRevenue: 0, salesCount: 0 }),
    getManySalesTotalsByPeriod: () => Promise.resolve([]),
    getManyProductSalesTotals: () => Promise.resolve(world.productTotals),
    getManyProductTypeSalesTotals: () => {
      const byType = new Map<ProductType, ProductSalesTotals>();

      for (const total of world.productTotals) {
        const current = byType.get(total.type);
        byType.set(total.type, {
          ...total,
          quantity: (current?.quantity ?? 0) + total.quantity,
          totalRevenue: (current?.totalRevenue ?? 0) + total.totalRevenue,
        });
      }

      return Promise.resolve([...byType.values()]);
    },
    getManySellerSalesTotals: () => Promise.resolve(world.sellerTotals),
  };

  return new ReportsService(repository);
}

Given(
  'que no período houve {int} vendas somando {float}',
  function (this: ReportsWorld, salesCount: number, totalRevenue: number) {
    this.totals = { salesCount, totalRevenue };
  },
);

Given(
  'que no período foram vendidos:',
  function (this: ReportsWorld, table: DataTable) {
    this.productTotals = table.hashes().map((row) => ({
      productId: `${row.produto}-id`,
      name: row.produto,
      type: row.tipo as ProductType,
      quantity: Number(row.quantidade),
      totalRevenue: Number(row.faturamento),
    }));
  },
);

Given(
  'que no período os vendedores venderam:',
  function (this: ReportsWorld, table: DataTable) {
    this.sellerTotals = table.hashes().map((row) => ({
      userId: userId(row.vendedor),
      username: row.vendedor,
      deletedAt: null,
      salesCount: Number(row.vendas),
      totalRevenue: Number(row.faturamento),
    }));
  },
);

Given(
  'que o vendedor {string} foi desligado',
  function (this: ReportsWorld, username: string) {
    this.sellerTotals.find((total) => total.username === username)!.deletedAt =
      new Date('2026-09-15');
  },
);

When(
  'o resumo de vendas de {string} a {string} for gerado',
  async function (this: ReportsWorld, from: string, to: string) {
    this.summary = await captureError(this, () =>
      buildService(this).getSalesSummary(
        new ReportPeriod({ from: new Date(from), to: new Date(to) }),
      ),
    );
  },
);

When(
  'o relatório de vendas por produto for gerado com limite de {int}',
  async function (this: ReportsWorld, limit: number) {
    const report = await buildService(this).getSalesByProduct(SEPTEMBER, {
      limit,
    });
    this.ranking = report.map((total) => total.name);
  },
);

When(
  'o relatório de vendas por tipo for gerado',
  async function (this: ReportsWorld) {
    const report = await buildService(this).getSalesByType(SEPTEMBER);
    this.ranking = report.map((total) => total.type);
  },
);

When(
  'o relatório de vendas por vendedor for gerado',
  async function (this: ReportsWorld) {
    this.sellerReport = await buildService(this).getSalesBySeller(SEPTEMBER);
    this.ranking = this.sellerReport.map((total) => total.username);
  },
);

Then(
  'o faturamento é {float} com ticket médio {float}',
  function (this: ReportsWorld, totalRevenue: number, averageTicket: number) {
    assert.equal(this.summary!.totalRevenue, totalRevenue);
    assert.equal(this.summary!.averageTicket, averageTicket);
  },
);

Then('o ranking é {string}', function (this: ReportsWorld, names: string) {
  assert.deepEqual(
    this.ranking,
    names.split(',').map((name) => name.trim()),
  );
});

Then(
  'o ticket médio de {string} é {float}',
  function (this: ReportsWorld, username: string, averageTicket: number) {
    const seller = this.sellerReport!.find(
      (total) => total.username === username,
    )!;

    assert.equal(seller.averageTicket, averageTicket);
  },
);
