import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsPositive,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export class CreateSaleItemDto {
  @IsUUID('all', { message: 'Informe um produto válido.' })
  productId!: string;

  @IsInt({ message: 'A quantidade deve ser um número inteiro.' })
  @IsPositive({ message: 'A quantidade deve ser maior que zero.' })
  quantity!: number;
}

export class CreateSaleDto {
  @IsArray({ message: 'Os itens da venda devem ser uma lista.' })
  @ArrayMinSize(1, { message: 'A venda deve ter pelo menos um item.' })
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items!: CreateSaleItemDto[];
}
