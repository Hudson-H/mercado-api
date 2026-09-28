import { IsIn, IsOptional } from 'class-validator';
import type { ReportGroupBy } from '../types/report.types';
import { SalesReportQueryDto } from './sales-report-query.dto';

export class SalesSummaryQueryDto extends SalesReportQueryDto {
  @IsOptional()
  @IsIn(['day', 'month'], { message: 'O agrupamento deve ser day ou month.' })
  groupBy?: ReportGroupBy;
}
