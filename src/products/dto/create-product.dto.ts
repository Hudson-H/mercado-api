import {
  IsIn,
  IsNumber,
  IsPositive,
  IsString,
  MinLength,
} from 'class-validator';
import { ProductType } from '../entities/product.entity';

export class CreateProductDto {
  @IsString({ message: 'O nome do produto deve ser um texto.' })
  @MinLength(1, { message: 'O nome do produto é obrigatório.' })
  name!: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message: 'O preço deve ser um número com no máximo duas casas decimais.',
    },
  )
  @IsPositive({ message: 'O preço deve ser maior que zero.' })
  price!: number;

  @IsIn(Object.values(ProductType), { message: 'Tipo de produto inválido.' })
  type!: ProductType;
}
