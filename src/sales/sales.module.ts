import { Module } from '@nestjs/common';
import { InventoryModule } from '../inventory/inventory.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ProductsModule } from '../products/products.module';
import { PrismaSalesRepository } from './repositories/prisma-sales.repository';
import { SALES_REPOSITORY } from './repositories/sales.repository.token';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

@Module({
  imports: [PrismaModule, ProductsModule, InventoryModule],
  controllers: [SalesController],
  providers: [
    SalesService,
    {
      provide: SALES_REPOSITORY,
      useClass: PrismaSalesRepository,
    },
  ],
  exports: [SALES_REPOSITORY],
})
export class SalesModule {}
