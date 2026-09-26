import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResult } from '../common/types/pagination.types';
import { Product } from '../products/entities/product.entity';
import type { ProductRepository } from '../products/repositories/products.repository';
import { PRODUCTS_REPOSITORY } from '../products/repositories/products.repository.token';
import { InsufficientLotQuantityError } from './entities/insufficient-lot-quantity.error';
import { InventoryLot } from './entities/inventory-lot.entity';
import { InventoryMovement } from './entities/inventory-movement.entity';
import type { InventoryRepository } from './repositories/inventory.repository';
import { INVENTORY_REPOSITORY } from './repositories/inventory.repository.token';
import {
  InventoryAdjustment,
  MovementFilters,
  ProductStock,
  WithdrawalPlanItem,
} from './types/inventory.types';

@Injectable()
export class InventoryService {
  constructor(
    @Inject(INVENTORY_REPOSITORY)
    private inventoryRepository: InventoryRepository,
    @Inject(PRODUCTS_REPOSITORY)
    private productRepository: ProductRepository,
  ) {}

  async createEntry(lot: InventoryLot, userId: string): Promise<InventoryLot> {
    const product = await this.findProductOrFail(lot.productId);

    if (product.deletedAt) {
      throw new ConflictException(
        'Não é possível dar entrada em estoque de um produto excluído.',
      );
    }

    if (lot.purchaseDate.getTime() > Date.now()) {
      throw new BadRequestException('A data de compra não pode ser futura.');
    }

    return await this.inventoryRepository.createInventoryLot(lot, userId);
  }

  async buildWithdrawalPlan(
    productId: string,
    quantity: number,
  ): Promise<WithdrawalPlanItem[]> {
    const lots =
      await this.inventoryRepository.getManyAvailableInventoryLotsByProductId(
        productId,
      );

    const orderedLots = [...lots].sort(
      (a, b) =>
        a.purchaseDate.getTime() - b.purchaseDate.getTime() ||
        (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0),
    );

    const plan: WithdrawalPlanItem[] = [];
    let remaining = quantity;

    for (const lot of orderedLots) {
      if (remaining === 0) {
        break;
      }

      if (lot.quantity <= 0) {
        continue;
      }

      const withdrawn = Math.min(lot.quantity, remaining);
      plan.push({ inventoryId: lot.id!, quantity: withdrawn });
      remaining -= withdrawn;
    }

    if (remaining > 0) {
      const product = await this.productRepository.getOneProductById(productId);

      throw new ConflictException(
        `Saldo insuficiente em estoque para o produto ${product?.name ?? productId}.`,
      );
    }

    return plan;
  }

  async createAdjustment(
    adjustment: InventoryAdjustment,
    userId: string,
  ): Promise<InventoryMovement[]> {
    const product = await this.findProductOrFail(adjustment.productId);

    if (adjustment.direction === 'IN' && !adjustment.inventoryId) {
      throw new BadRequestException(
        'Informe o lote (inventoryId) para o ajuste de entrada.',
      );
    }

    const lot = adjustment.inventoryId
      ? await this.findProductLotOrFail(
          adjustment.inventoryId,
          adjustment.productId,
        )
      : null;

    const movementBase = {
      productId: adjustment.productId,
      userId,
      reason: adjustment.reason,
    };

    let movements: InventoryMovement[];

    if (adjustment.direction === 'IN') {
      if (product.deletedAt) {
        throw new ConflictException(
          'Não é possível fazer ajuste de entrada em um produto excluído.',
        );
      }

      movements = [
        new InventoryMovement({
          ...movementBase,
          inventoryId: lot!.id!,
          type: 'ADJUSTMENT_IN',
          quantity: adjustment.quantity,
        }),
      ];
    } else if (lot) {
      if (lot.quantity < adjustment.quantity) {
        throw new ConflictException(
          'O lote não tem saldo suficiente para o ajuste.',
        );
      }

      movements = [
        new InventoryMovement({
          ...movementBase,
          inventoryId: lot.id!,
          type: 'ADJUSTMENT_OUT',
          quantity: adjustment.quantity,
        }),
      ];
    } else {
      const plan = await this.buildWithdrawalPlan(
        adjustment.productId,
        adjustment.quantity,
      );

      movements = plan.map(
        (item) =>
          new InventoryMovement({
            ...movementBase,
            inventoryId: item.inventoryId,
            type: 'ADJUSTMENT_OUT',
            quantity: item.quantity,
          }),
      );
    }

    try {
      return await this.inventoryRepository.createInventoryMovements(movements);
    } catch (error) {
      if (error instanceof InsufficientLotQuantityError) {
        throw new ConflictException(
          'O saldo do lote mudou durante a operação. Tente novamente.',
        );
      }

      throw error;
    }
  }

  async listProductStocks(
    take: number = 10,
    cursor?: string,
  ): Promise<PaginatedResult<ProductStock>> {
    const stocks = await this.inventoryRepository.getManyProductStocksPaginated(
      take,
      cursor,
    );

    const hasNextPage = stocks.length > take;

    const data = hasNextPage ? stocks.slice(0, take) : stocks;

    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].productId : null;

    return {
      data,
      nextCursor,
    };
  }

  async listProductLots(productId: string): Promise<InventoryLot[] | []> {
    await this.findProductOrFail(productId);

    return await this.inventoryRepository.getManyInventoryLotsByProductId(
      productId,
    );
  }

  async listMovements(
    take: number = 10,
    filters: MovementFilters = {},
    cursor?: string,
  ): Promise<PaginatedResult<InventoryMovement>> {
    const movements =
      await this.inventoryRepository.getManyInventoryMovementsPaginated(
        take,
        filters,
        cursor,
      );

    const hasNextPage = movements.length > take;

    const data = hasNextPage ? movements.slice(0, take) : movements;

    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].id! : null;

    return {
      data,
      nextCursor,
    };
  }

  private async findProductOrFail(productId: string): Promise<Product> {
    const product = await this.productRepository.getOneProductById(productId);

    if (!product) {
      throw new NotFoundException('Produto não encontrado.');
    }

    return product;
  }

  private async findProductLotOrFail(
    inventoryId: string,
    productId: string,
  ): Promise<InventoryLot> {
    const lot =
      await this.inventoryRepository.getOneInventoryLotById(inventoryId);

    if (!lot || lot.productId !== productId) {
      throw new NotFoundException('Lote não encontrado para este produto.');
    }

    return lot;
  }
}
