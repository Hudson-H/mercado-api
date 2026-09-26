import { Type } from 'class-transformer';
import { IsDate, IsInt, IsPositive, IsUUID } from 'class-validator';

export class CreateInventoryDto {
  @IsUUID('all', { message: 'Informe um produto válido.' })
  productId!: string;

  @IsInt({ message: 'A quantidade deve ser um número inteiro.' })
  @IsPositive({ message: 'A quantidade deve ser maior que zero.' })
  quantity!: number;

  @Type(() => Date)
  @IsDate({ message: 'Informe uma data de compra válida.' })
  purchaseDate!: Date;
}
