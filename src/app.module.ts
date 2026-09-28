import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
//import { AppController } from './app.controller';
//import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { RolesModule } from './roles/roles.module';
import { ProductsModule } from './products/products.module';
import { InventoryModule } from './inventory/inventory.module';
import { SalesModule } from './sales/sales.module';
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    AuthModule,
    RolesModule,
    ProductsModule,
    InventoryModule,
    SalesModule,
    ReportsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
