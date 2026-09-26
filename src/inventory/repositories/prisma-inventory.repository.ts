import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsufficientLotQuantityError } from '../entities/insufficient-lot-quantity.error';
import { InventoryLot } from '../entities/inventory-lot.entity';
import {
  InventoryMovement,
  MovementType,
} from '../entities/inventory-movement.entity';
import { MovementFilters, ProductStock } from '../types/inventory.types';
import { InventoryRepository } from './inventory.repository';

const INBOUND_MOVEMENT_TYPES: MovementType[] = ['ENTRY', 'ADJUSTMENT_IN'];

@Injectable()
export class PrismaInventoryRepository implements InventoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOneInventoryLotById(id: string): Promise<InventoryLot | null> {
    return await this.prisma.inventory.findUnique({
      where: { id },
    });
  }

  async getManyInventoryLotsByProductId(
    productId: string,
  ): Promise<InventoryLot[] | []> {
    return await this.prisma.inventory.findMany({
      where: { productId },
      orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async getManyAvailableInventoryLotsByProductId(
    productId: string,
  ): Promise<InventoryLot[] | []> {
    return await this.prisma.inventory.findMany({
      where: { productId, quantity: { gt: 0 } },
      orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async getManyProductStocksPaginated(
    take: number,
    cursor?: string,
  ): Promise<ProductStock[] | []> {
    const products = await this.prisma.products.findMany({
      take: take + 1,
      skip: cursor ? 1 : undefined,
      cursor: cursor ? { id: cursor } : undefined,
      select: {
        id: true,
        name: true,
        inventories: { select: { quantity: true } },
      },
    });

    return products.map((product) => ({
      productId: product.id,
      name: product.name,
      stock: product.inventories.reduce(
        (total, lot) => total + lot.quantity,
        0,
      ),
    }));
  }

  async getManyInventoryMovementsPaginated(
    take: number,
    filters: MovementFilters,
    cursor?: string,
  ): Promise<InventoryMovement[] | []> {
    return await this.prisma.inventoryMovements.findMany({
      take: take + 1,
      skip: cursor ? 1 : undefined,
      cursor: cursor ? { id: cursor } : undefined,
      where: {
        productId: filters.productId,
        type: filters.type,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  async createInventoryLot(
    lot: InventoryLot,
    userId: string,
  ): Promise<InventoryLot> {
    return await this.prisma.$transaction(async (tx) => {
      const createdLot = await tx.inventory.create({
        data: {
          productId: lot.productId,
          quantity: lot.quantity,
          purchaseDate: lot.purchaseDate,
        },
      });

      await tx.inventoryMovements.create({
        data: {
          inventoryId: createdLot.id,
          productId: createdLot.productId,
          userId,
          type: 'ENTRY',
          quantity: createdLot.quantity,
        },
      });

      return createdLot;
    });
  }

  async createInventoryMovements(
    movements: InventoryMovement[],
  ): Promise<InventoryMovement[]> {
    return await this.prisma.$transaction(async (tx) => {
      const createdMovements: InventoryMovement[] = [];

      for (const movement of movements) {
        if (INBOUND_MOVEMENT_TYPES.includes(movement.type)) {
          await tx.inventory.update({
            where: { id: movement.inventoryId },
            data: { quantity: { increment: movement.quantity } },
          });
        } else {
          const { count } = await tx.inventory.updateMany({
            where: {
              id: movement.inventoryId,
              quantity: { gte: movement.quantity },
            },
            data: { quantity: { decrement: movement.quantity } },
          });

          if (count === 0) {
            throw new InsufficientLotQuantityError(movement.inventoryId);
          }
        }

        createdMovements.push(
          await tx.inventoryMovements.create({
            data: {
              inventoryId: movement.inventoryId,
              productId: movement.productId,
              userId: movement.userId,
              type: movement.type,
              quantity: movement.quantity,
              reason: movement.reason,
              saleItemId: movement.saleItemId,
            },
          }),
        );
      }

      return createdMovements;
    });
  }
}
