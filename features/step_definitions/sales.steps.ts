import { DataTable, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { AuthenticatedUser } from '../../src/auth/types/auth.types';
import type { PaginatedResult } from '../../src/common/types/pagination.types';
import { InsufficientLotQuantityError } from '../../src/inventory/entities/insufficient-lot-quantity.error';
import { InventoryService } from '../../src/inventory/inventory.service';
import { Sale } from '../../src/sales/entities/sale.entity';
import type { SaleRepository } from '../../src/sales/repositories/sales.repository';
import { SalesService } from '../../src/sales/sales.service';
import type {
  SaleItemWithdrawal,
  SaleQueryFilters,
} from '../../src/sales/types/sale.types';
import { captureError } from '../support/capture-error';
import {
  buildInventoryRepository,
  buildProductRepository,
  ensureStock,
  productId,
  StockWorld,
} from '../support/in-memory-stock';
import { userId } from '../support/in-memory-users';
import { paginate } from '../support/paginate';

interface SalesWorld extends StockWorld {
  sales: Sale[];
  stockChangesWhileSaving: number;
  sale?: Sale;
  page?: PaginatedResult<Sale>;
}

function ensureSales(world: SalesWorld): void {
  ensureStock(world);
  world.sales ??= [];
  world.stockChangesWhileSaving ??= 0;
}

function buildSaleRepository(world: SalesWorld): SaleRepository {
  return {
    getOneSaleById: (id: string) =>
      Promise.resolve(world.sales.find((sale) => sale.id === id) ?? null),
    getManySalesPaginated: (
      take: number,
      { period, sellerId }: SaleQueryFilters,
      cursor?: string,
    ) =>
      Promise.resolve(
        paginate(
          world.sales.filter(
            (sale) =>
              (!sellerId || sale.userId === sellerId) &&
              (!period.gte || sale.date! >= period.gte) &&
              (!period.lt || sale.date! < period.lt),
          ),
          take,
          cursor,
        ),
      ),
    createSale: (sale: Sale, withdrawals: SaleItemWithdrawal[]) => {
      if (world.stockChangesWhileSaving > 0) {
        world.stockChangesWhileSaving--;
        return Promise.reject(
          new InsufficientLotQuantityError(withdrawals[0].lots[0].inventoryId),
        );
      }

      for (const withdrawal of withdrawals) {
        for (const item of withdrawal.lots) {
          world.lots.find((lot) => lot.id === item.inventoryId)!.quantity -=
            item.quantity;
        }
      }

      const created = new Sale({
        ...sale,
        id: `venda-${world.sales.length + 1}`,
        date: new Date(),
      });
      world.sales.push(created);
      return Promise.resolve(created);
    },
  };
}

function buildService(world: SalesWorld): SalesService {
  const productRepository = buildProductRepository(world);

  return new SalesService(
    buildSaleRepository(world),
    productRepository,
    new InventoryService(buildInventoryRepository(world), productRepository),
  );
}

function requester(username: string, roleName: string): AuthenticatedUser {
  return {
    id: userId(username),
    email: `${username}@mercado.com`,
    roles: [roleName],
  };
}

function sellerIds(usernames: string): string[] {
  return usernames.split(',').map((name) => userId(name.trim()));
}

Given(
  'que o estoque muda {int} vez(es) durante a gravação da venda',
  function (this: SalesWorld, times: number) {
    this.stockChangesWhileSaving = times;
  },
);

Given(
  'que o vendedor {string} registrou uma venda em {string}',
  function (this: SalesWorld, username: string, date: string) {
    ensureSales(this);
    this.sales.push(
      new Sale({
        id: `venda-${username}`,
        userId: userId(username),
        date: new Date(`${date}T15:00:00Z`),
        totalSalePrice: 10,
        items: [],
      }),
    );
  },
);

When(
  'o vendedor {string} vender:',
  async function (this: SalesWorld, username: string, table: DataTable) {
    ensureSales(this);
    const items = table.raw().map(([name, quantity]) => ({
      productId: productId(name),
      quantity: Number(quantity),
    }));

    this.sale = await captureError(this, () =>
      buildService(this).createSale(items, userId(username)),
    );
  },
);

When(
  '{string} com o cargo {string} listar as vendas',
  async function (this: SalesWorld, username: string, roleName: string) {
    this.page = await buildService(this).listSales(
      10,
      {},
      requester(username, roleName),
    );
  },
);

When(
  '{string} com o cargo {string} listar as vendas de {string} a {string}',
  async function (
    this: SalesWorld,
    username: string,
    roleName: string,
    from: string,
    to: string,
  ) {
    this.page = await captureError(this, () =>
      buildService(this).listSales(
        10,
        { from: new Date(from), to: new Date(to) },
        requester(username, roleName),
      ),
    );
  },
);

When(
  '{string} com o cargo {string} consultar a venda de {string}',
  async function (
    this: SalesWorld,
    username: string,
    roleName: string,
    seller: string,
  ) {
    this.sale = await captureError(this, () =>
      buildService(this).getSale(
        `venda-${seller}`,
        requester(username, roleName),
      ),
    );
  },
);

Then(
  'a venda é registrada com total {float}',
  function (this: SalesWorld, total: number) {
    assert.equal(this.error, undefined);
    assert.equal(this.sales.length, 1);
    assert.equal(this.sale!.totalSalePrice, total);
  },
);

Then(
  'a venda tem um único item com {int} unidades de {string}',
  function (this: SalesWorld, quantity: number, name: string) {
    assert.equal(this.sale!.items.length, 1);
    assert.equal(this.sale!.items[0].productId, productId(name));
    assert.equal(this.sale!.items[0].quantity, quantity);
  },
);

Then(
  'são listadas as vendas de {string}',
  function (this: SalesWorld, usernames: string) {
    assert.deepEqual(
      this.page!.data.map((sale) => sale.userId),
      sellerIds(usernames),
    );
  },
);
