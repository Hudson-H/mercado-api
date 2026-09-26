import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseBoolPipe,
  ParseEnumPipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductType } from './entities/product.entity';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Post('new')
  @HttpCode(201)
  async createProduct(@Body() createProductDto: CreateProductDto) {
    const product = new Product({
      name: createProductDto.name,
      price: createProductDto.price,
      type: createProductDto.type,
    });

    return await this.productsService.createProduct(product);
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER', 'SELLER')
  @Get('list')
  async listProducts(
    @Query('take', new DefaultValuePipe(10), ParseIntPipe) take: number,
    @Query('includeInactive', new DefaultValuePipe(false), ParseBoolPipe)
    includeInactive: boolean,
    @Query(
      'type',
      new ParseEnumPipe(ProductType, {
        optional: true,
        exceptionFactory: () =>
          new BadRequestException('Tipo de produto inválido.'),
      }),
    )
    type?: ProductType,
    @Query('name') name?: string,
    @Query('cursor') cursor?: string,
  ) {
    return await this.productsService.listProducts(
      take,
      { type, name, includeInactive },
      cursor,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER', 'SELLER')
  @Get(':id')
  async getProduct(@Param('id', ParseUUIDPipe) id: string) {
    return await this.productsService.getProduct(id);
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Patch(':id')
  async updateProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return await this.productsService.updateProduct(id, {
      name: updateProductDto.name,
      price: updateProductDto.price,
      type: updateProductDto.type,
    });
  }

  @Auth('ADMIN', 'MANAGER', 'STOCK_CHECKER')
  @Delete(':id')
  @HttpCode(204)
  async deleteProduct(@Param('id', ParseUUIDPipe) id: string) {
    await this.productsService.deleteProduct(id);
  }
}
