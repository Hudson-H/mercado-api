import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { PaginatedResult } from '../../src/common/types/pagination.types';
import { InventoryLot } from '../../src/inventory/entities/inventory-lot.entity';
import {
  Product,
  ProductType,
} from '../../src/products/entities/product.entity';
import { ProductsService } from '../../src/products/products.service';
import type { ProductWithStock } from '../../src/products/types/product.types';
import { captureError } from '../support/capture-error';
import {
  buildProductRepository,
  ensureStock,
  lotId,
  productId,
  StockWorld,
} from '../support/in-memory-stock';

interface ProductsWorld extends StockWorld {
  page?: PaginatedResult<Product>;
  product?: ProductWithStock;
}

function buildService(world: StockWorld): ProductsService {
  return new ProductsService(buildProductRepository(world));
}

function findProduct(world: StockWorld, name: string): Product {
  return world.products.find((product) => product.id === productId(name))!;
}

Given(
  'que o produto {string} custa {float}',
  function (this: StockWorld, name: string, price: number) {
    ensureStock(this);
    this.products.push(
      new Product({ id: productId(name), name, price, type: 'FOOD' }),
    );
  },
);

Given(
  'que o produto {string} foi excluído',
  function (this: StockWorld, name: string) {
    findProduct(this, name).deletedAt = new Date('2026-09-01');
  },
);

Given(
  'que o produto {string} tem um lote de {int} unidades comprado em {string}',
  function (
    this: StockWorld,
    name: string,
    quantity: number,
    purchaseDate: string,
  ) {
    this.lots.push(
      new InventoryLot({
        id: lotId(name, purchaseDate),
        productId: productId(name),
        quantity,
        purchaseDate: new Date(purchaseDate),
      }),
    );
  },
);

When(
  'for cadastrado o produto {string} do tipo {string} custando {float}',
  async function (
    this: StockWorld,
    name: string,
    type: ProductType,
    price: number,
  ) {
    ensureStock(this);
    await buildService(this).createProduct(new Product({ name, price, type }));
  },
);

When(
  'o produto {string} for consultado',
  async function (this: ProductsWorld, name: string) {
    ensureStock(this);
    this.product = await captureError(this, () =>
      buildService(this).getProduct(productId(name)),
    );
  },
);

When(
  'a lista de produtos for consultada',
  async function (this: ProductsWorld) {
    this.page = await buildService(this).listProducts(10);
  },
);

When(
  'a lista de produtos for consultada com {int} por página',
  async function (this: ProductsWorld, take: number) {
    this.page = await buildService(this).listProducts(take);
  },
);

When(
  'o preço de {string} for alterado para {float}',
  async function (this: StockWorld, name: string, price: number) {
    await captureError(this, () =>
      buildService(this).updateProduct(productId(name), { price }),
    );
  },
);

When(
  'o produto {string} for excluído',
  async function (this: StockWorld, name: string) {
    await captureError(this, () =>
      buildService(this).deleteProduct(productId(name)),
    );
  },
);

Then(
  'o produto {string} está ativo custando {float}',
  function (this: StockWorld, name: string, price: number) {
    assert.equal(this.error, undefined);
    const product = findProduct(this, name);

    assert.equal(product.deletedAt, null);
    assert.equal(product.price, price);
  },
);

Then(
  'o produto consultado tem saldo {int}',
  function (this: ProductsWorld, stock: number) {
    assert.equal(this.product!.stock, stock);
  },
);

Then(
  'a página traz os produtos {string}',
  function (this: ProductsWorld, names: string) {
    assert.deepEqual(
      this.page!.data.map((product) => product.name),
      names.split(',').map((name) => name.trim()),
    );
  },
);

Then(
  'o produto {string} fica inativo',
  function (this: StockWorld, name: string) {
    assert.equal(this.error, undefined);
    assert.ok(findProduct(this, name).deletedAt);
  },
);
