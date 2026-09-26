import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
} from 'class-validator';
import type { AdjustmentDirection } from '../types/inventory.types';

export class CreateAdjustmentDto {
  @IsUUID('all', { message: 'Informe um produto válido.' })
  productId!: string;

  @IsInt({ message: 'A quantidade deve ser um número inteiro.' })
  @IsPositive({ message: 'A quantidade deve ser maior que zero.' })
  quantity!: number;

  @IsIn(['IN', 'OUT'], { message: 'O sentido do ajuste deve ser IN ou OUT.' })
  direction!: AdjustmentDirection;

  @IsString({ message: 'O motivo deve ser um texto.' })
  @IsNotEmpty({ message: 'O motivo do ajuste é obrigatório.' })
  reason!: string;

  @IsOptional()
  @IsUUID('all', { message: 'Informe um lote válido.' })
  inventoryId?: string;
}
