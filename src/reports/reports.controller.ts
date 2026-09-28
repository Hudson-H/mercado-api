import { Controller, Get, Query } from '@nestjs/common';
import { Auth } from '../auth/decorators/auth.decorator';
import { SalesByProductQueryDto } from './dto/sales-by-product-query.dto';
import { SalesReportQueryDto } from './dto/sales-report-query.dto';
import { SalesSummaryQueryDto } from './dto/sales-summary-query.dto';
import { ReportPeriod } from './entities/report-period.entity';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Auth('ADMIN', 'MANAGER', 'FINANCIAL_ANALYST')
  @Get('sales/summary')
  async getSalesSummary(@Query() salesSummaryQueryDto: SalesSummaryQueryDto) {
    const period = new ReportPeriod({
      from: salesSummaryQueryDto.from,
      to: salesSummaryQueryDto.to,
    });

    return await this.reportsService.getSalesSummary(
      period,
      salesSummaryQueryDto.groupBy,
    );
  }

  @Auth('ADMIN', 'MANAGER', 'FINANCIAL_ANALYST')
  @Get('sales/by-product')
  async getSalesByProduct(
    @Query() salesByProductQueryDto: SalesByProductQueryDto,
  ) {
    const period = new ReportPeriod({
      from: salesByProductQueryDto.from,
      to: salesByProductQueryDto.to,
    });

    return await this.reportsService.getSalesByProduct(period, {
      type: salesByProductQueryDto.type,
      limit: salesByProductQueryDto.limit,
    });
  }

  @Auth('ADMIN', 'MANAGER', 'FINANCIAL_ANALYST')
  @Get('sales/by-type')
  async getSalesByType(@Query() salesReportQueryDto: SalesReportQueryDto) {
    const period = new ReportPeriod({
      from: salesReportQueryDto.from,
      to: salesReportQueryDto.to,
    });

    return await this.reportsService.getSalesByType(period);
  }

  @Auth('ADMIN', 'MANAGER', 'FINANCIAL_ANALYST')
  @Get('sales/by-seller')
  async getSalesBySeller(@Query() salesReportQueryDto: SalesReportQueryDto) {
    const period = new ReportPeriod({
      from: salesReportQueryDto.from,
      to: salesReportQueryDto.to,
    });

    return await this.reportsService.getSalesBySeller(period);
  }
}
