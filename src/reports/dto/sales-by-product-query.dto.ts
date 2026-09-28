import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';
import { ProductType } from '../../products/entities/product.entity';
import { SalesReportQueryDto } from './sales-report-query.dto';

export class SalesByProductQueryDto extends SalesReportQueryDto {
  @IsOptional()
  @IsEnum(ProductType, { message: 'Tipo de produto inválido.' })
  type?: ProductType;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'O limite deve ser um número inteiro.' })
  @IsPositive({ message: 'O limite deve ser maior que zero.' })
  limit?: number;
}
