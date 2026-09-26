import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ProductsModule } from '../products/products.module';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { INVENTORY_REPOSITORY } from './repositories/inventory.repository.token';
import { PrismaInventoryRepository } from './repositories/prisma-inventory.repository';

@Module({
  imports: [PrismaModule, ProductsModule],
  controllers: [InventoryController],
  providers: [
    InventoryService,
    {
      provide: INVENTORY_REPOSITORY,
      useClass: PrismaInventoryRepository,
    },
  ],
  exports: [INVENTORY_REPOSITORY, InventoryService],
})
export class InventoryModule {}
