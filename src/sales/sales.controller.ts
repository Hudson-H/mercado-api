import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  Param,
  ParseDatePipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/auth.types';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesService } from './sales.service';

@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Auth('SELLER', 'ADMIN', 'MANAGER')
  @Post('new')
  @HttpCode(201)
  async createSale(
    @Body() createSaleDto: CreateSaleDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return await this.salesService.createSale(
      createSaleDto.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
      currentUser.id,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'FINANCIAL_ANALYST', 'SELLER')
  @Get('list')
  async listSales(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query(
      'from',
      new ParseDatePipe({
        optional: true,
        exceptionFactory: () =>
          new BadRequestException('Informe uma data inicial válida.'),
      }),
    )
    from?: Date,
    @Query(
      'to',
      new ParseDatePipe({
        optional: true,
        exceptionFactory: () =>
          new BadRequestException('Informe uma data final válida.'),
      }),
    )
    to?: Date,
    @Query('sellerId', new ParseUUIDPipe({ optional: true }))
    sellerId?: string,
    @Query('cursor') cursor?: string,
  ) {
    return await this.salesService.listSales(
      take,
      { from, to, sellerId },
      currentUser,
      cursor,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'FINANCIAL_ANALYST', 'SELLER')
  @Get(':id')
  async getSale(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return await this.salesService.getSale(id, currentUser);
  }
}
