import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaProductsRepository } from './repositories/prisma-products.repository';
import { PRODUCTS_REPOSITORY } from './repositories/products.repository.token';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [PrismaModule],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    {
      provide: PRODUCTS_REPOSITORY,
      useClass: PrismaProductsRepository,
    },
  ],
  exports: [PRODUCTS_REPOSITORY],
})
export class ProductsModule {}
