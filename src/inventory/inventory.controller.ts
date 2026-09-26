import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/auth.types';
import { CreateAdjustmentDto } from './dto/create-adjustment.dto';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { InventoryLot } from './entities/inventory-lot.entity';
import { MovementType } from './entities/inventory-movement.entity';
import { InventoryService } from './inventory.service';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Post('new')
  @HttpCode(201)
  async createEntry(
    @Body() createInventoryDto: CreateInventoryDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    const lot = new InventoryLot({
      productId: createInventoryDto.productId,
      quantity: createInventoryDto.quantity,
      purchaseDate: createInventoryDto.purchaseDate,
    });

    return await this.inventoryService.createEntry(lot, currentUser.id);
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Get('list')
  async listProductStocks(
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query('cursor') cursor?: string,
  ) {
    return await this.inventoryService.listProductStocks(take, cursor);
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Post('adjustments/new')
  @HttpCode(201)
  async createAdjustment(
    @Body() createAdjustmentDto: CreateAdjustmentDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return await this.inventoryService.createAdjustment(
      {
        productId: createAdjustmentDto.productId,
        quantity: createAdjustmentDto.quantity,
        direction: createAdjustmentDto.direction,
        reason: createAdjustmentDto.reason,
        inventoryId: createAdjustmentDto.inventoryId,
      },
      currentUser.id,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Get('movements/list')
  async listMovements(
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query('productId', new ParseUUIDPipe({ optional: true }))
    productId?: string,
    @Query(
      'type',
      new ParseEnumPipe(MovementType, {
        optional: true,
        exceptionFactory: () =>
          new BadRequestException('Tipo de movimentação inválido.'),
      }),
    )
    type?: MovementType,
    @Query('cursor') cursor?: string,
  ) {
    return await this.inventoryService.listMovements(
      take,
      { productId, type },
      cursor,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Get('products/:productId')
  async listProductLots(@Param('productId', ParseUUIDPipe) productId: string) {
    return await this.inventoryService.listProductLots(productId);
  }
}
