import { World } from '@cucumber/cucumber';
import { InventoryLot } from '../../src/inventory/entities/inventory-lot.entity';
import { InventoryMovement } from '../../src/inventory/entities/inventory-movement.entity';
import type { InventoryRepository } from '../../src/inventory/repositories/inventory.repository';
import { Product } from '../../src/products/entities/product.entity';
import type { ProductRepository } from '../../src/products/repositories/products.repository';
import { ProductFilters } from '../../src/products/types/product.types';
import { paginate } from './paginate';

export interface StockWorld extends World {
  products: Product[];
  lots: InventoryLot[];
  movements: InventoryMovement[];
  error?: unknown;
}

export function productId(name: string): string {
  return `${name}-id`;
}

export function lotId(productName: string, purchaseDate: string): string {
  return `${productId(productName)}@${purchaseDate}`;
}

export function ensureStock(world: StockWorld): void {
  world.products ??= [];
  world.lots ??= [];
  world.movements ??= [];
}

export function stockOf(world: StockWorld, productName: string): number {
  return world.lots
    .filter((lot) => lot.productId === productId(productName))
    .reduce((total, lot) => total + lot.quantity, 0);
}

export function buildProductRepository(world: StockWorld): ProductRepository {
  return {
    getOneProductById: (id: string) =>
      Promise.resolve(
        world.products.find((product) => product.id === id) ?? null,
      ),
    getOneProductStockById: (id: string) =>
      Promise.resolve(
        world.lots
          .filter((lot) => lot.productId === id)
          .reduce((total, lot) => total + lot.quantity, 0),
      ),
    getManyProductsPaginated: (
      take: number,
      filters: ProductFilters,
      cursor?: string,
    ) =>
      Promise.resolve(
        paginate(
          world.products.filter(
            (product) => filters.includeInactive || !product.deletedAt,
          ),
          take,
          cursor,
        ),
      ),
    createProduct: (product: Product) => {
      const created = new Product({ ...product, id: productId(product.name) });
      world.products.push(created);
      return Promise.resolve(created);
    },
    updateProduct: (product: Product) => {
      world.products = world.products.map((current) =>
        current.id === product.id ? product : current,
      );
      return Promise.resolve(product);
    },
    deleteProduct: (id: string, deletedAt: Date) => {
      world.products.find((product) => product.id === id)!.deletedAt =
        deletedAt;
      return Promise.resolve();
    },
  };
}

export function buildInventoryRepository(
  world: StockWorld,
): InventoryRepository {
  return {
    getOneInventoryLotById: (id: string) =>
      Promise.resolve(world.lots.find((lot) => lot.id === id) ?? null),
    getManyInventoryLotsByProductId: (id: string) =>
      Promise.resolve(world.lots.filter((lot) => lot.productId === id)),
    getManyAvailableInventoryLotsByProductId: (id: string) =>
      Promise.resolve(
        world.lots.filter((lot) => lot.productId === id && lot.quantity > 0),
      ),
    createInventoryLot: (lot: InventoryLot) => {
      const created = new InventoryLot({
        ...lot,
        id: `${lot.productId}@${lot.purchaseDate.toISOString().slice(0, 10)}`,
      });
      world.lots.push(created);
      return Promise.resolve(created);
    },
    createInventoryMovements: (movements: InventoryMovement[]) => {
      for (const movement of movements) {
        const lot = world.lots.find((l) => l.id === movement.inventoryId)!;
        lot.quantity +=
          movement.type === 'ADJUSTMENT_IN'
            ? movement.quantity
            : -movement.quantity;
        world.movements.push(movement);
      }
      return Promise.resolve(movements);
    },
  } as unknown as InventoryRepository;
}
