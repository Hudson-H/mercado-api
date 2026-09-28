import { Type } from 'class-transformer';
import { IsDate } from 'class-validator';

export class SalesReportQueryDto {
  @Type(() => Date)
  @IsDate({ message: 'Informe uma data inicial (from) válida.' })
  from!: Date;

  @Type(() => Date)
  @IsDate({ message: 'Informe uma data final (to) válida.' })
  to!: Date;
}
