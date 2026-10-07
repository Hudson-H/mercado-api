import { Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { InventoryLot } from '../../src/inventory/entities/inventory-lot.entity';
import { InventoryService } from '../../src/inventory/inventory.service';
import type {
  InventoryAdjustment,
  WithdrawalPlanItem,
} from '../../src/inventory/types/inventory.types';
import { captureError } from '../support/capture-error';
import {
  buildInventoryRepository,
  buildProductRepository,
  ensureStock,
  lotId,
  productId,
  StockWorld,
  stockOf,
} from '../support/in-memory-stock';

const STOCK_CHECKER_ID = 'conferente-id';

interface InventoryWorld extends StockWorld {
  plan?: WithdrawalPlanItem[];
  productLots?: InventoryLot[];
}

function buildService(world: StockWorld): InventoryService {
  return new InventoryService(
    buildInventoryRepository(world),
    buildProductRepository(world),
  );
}

async function adjust(
  world: StockWorld,
  adjustment: Omit<InventoryAdjustment, 'reason'>,
): Promise<void> {
  await captureError(world, () =>
    buildService(world).createAdjustment(
      { ...adjustment, reason: 'Conferência' },
      STOCK_CHECKER_ID,
    ),
  );
}

When(
  'for registrada a entrada de {int} unidades de {string} compradas em {string}',
  async function (
    this: StockWorld,
    quantity: number,
    name: string,
    purchaseDate: string,
  ) {
    await captureError(this, () =>
      buildService(this).createEntry(
        new InventoryLot({
          productId: productId(name),
          quantity,
          purchaseDate: new Date(purchaseDate),
        }),
        STOCK_CHECKER_ID,
      ),
    );
  },
);

When(
  'for planejada a baixa de {int} unidades de {string}',
  async function (this: InventoryWorld, quantity: number, name: string) {
    this.plan = await captureError(this, () =>
      buildService(this).buildWithdrawalPlan(productId(name), quantity),
    );
  },
);

When(
  'for feito um ajuste de saída de {int} unidades de {string}',
  async function (this: StockWorld, quantity: number, name: string) {
    await adjust(this, {
      productId: productId(name),
      quantity,
      direction: 'OUT',
    });
  },
);

When(
  'for feito um ajuste de entrada de {int} unidades de {string} sem informar o lote',
  async function (this: StockWorld, quantity: number, name: string) {
    await adjust(this, {
      productId: productId(name),
      quantity,
      direction: 'IN',
    });
  },
);

When(
  'for feito um ajuste de {word} de {int} unidades no lote de {string} de {string}',
  async function (
    this: StockWorld,
    direction: string,
    quantity: number,
    purchaseDate: string,
    name: string,
  ) {
    await adjust(this, {
      productId: productId(name),
      quantity,
      direction: direction === 'entrada' ? 'IN' : 'OUT',
      inventoryId: lotId(name, purchaseDate),
    });
  },
);

When(
  'os lotes de {string} forem consultados',
  async function (this: InventoryWorld, name: string) {
    ensureStock(this);
    this.productLots = await captureError(this, () =>
      buildService(this).listProductLots(productId(name)),
    );
  },
);

Then(
  'o saldo de {string} é {int}',
  function (this: StockWorld, name: string, stock: number) {
    assert.equal(this.error, undefined);
    assert.equal(stockOf(this, name), stock);
  },
);

Then(
  'a baixa de {string} retira {int} unidades do lote de {string} e {int} do lote de {string}',
  function (
    this: InventoryWorld,
    name: string,
    firstQuantity: number,
    firstDate: string,
    secondQuantity: number,
    secondDate: string,
  ) {
    assert.deepEqual(this.plan, [
      { inventoryId: lotId(name, firstDate), quantity: firstQuantity },
      { inventoryId: lotId(name, secondDate), quantity: secondQuantity },
    ]);
  },
);

Then(
  'são listados {int} lotes',
  function (this: InventoryWorld, count: number) {
    assert.equal(this.productLots!.length, count);
  },
);
