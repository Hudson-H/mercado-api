import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  isInvertedPeriod,
  toInclusiveDateRange,
} from '../common/utils/date-range.util';
import { averageInCents, fromCents, toCents } from '../common/utils/money.util';
import { ReportPeriod } from './entities/report-period.entity';
import type { ReportRepository } from './repositories/reports.repository';
import { REPORTS_REPOSITORY } from './repositories/reports.repository.token';
import {
  ProductSalesFilters,
  ProductSalesTotals,
  ProductTypeSalesTotals,
  ReportGroupBy,
  ReportRange,
  SalesPeriodTotals,
  SalesSummary,
  SalesTotals,
  SellerSalesReport,
  SellerSalesTotals,
} from './types/report.types';

const PERIOD_LABEL_LENGTH: Record<ReportGroupBy, number> = {
  day: 'YYYY-MM-DD'.length,
  month: 'YYYY-MM'.length,
};

@Injectable()
export class ReportsService {
  constructor(
    @Inject(REPORTS_REPOSITORY)
    private reportRepository: ReportRepository,
  ) {}

  async getSalesSummary(
    period: ReportPeriod,
    groupBy: ReportGroupBy = 'day',
  ): Promise<SalesSummary> {
    const range = this.toRange(period);

    const totals = await this.reportRepository.getSalesTotals(range);

    const series = await this.reportRepository.getManySalesTotalsByPeriod(
      range,
      groupBy,
    );

    return {
      ...totals,
      averageTicket: this.averageTicket(totals),
      series: series.map((point: SalesPeriodTotals) => ({
        period: point.period
          .toISOString()
          .slice(0, PERIOD_LABEL_LENGTH[groupBy]),
        totalRevenue: point.totalRevenue,
        salesCount: point.salesCount,
        averageTicket: this.averageTicket(point),
      })),
    };
  }

  async getSalesByProduct(
    period: ReportPeriod,
    filters: ProductSalesFilters = {},
  ): Promise<ProductSalesTotals[]> {
    const totals = await this.reportRepository.getManyProductSalesTotals(
      this.toRange(period),
      filters.type,
    );

    const ranking = [...totals].sort(
      (a, b) =>
        b.quantity - a.quantity ||
        b.totalRevenue - a.totalRevenue ||
        a.name.localeCompare(b.name),
    );

    return filters.limit ? ranking.slice(0, filters.limit) : ranking;
  }

  async getSalesByType(
    period: ReportPeriod,
  ): Promise<ProductTypeSalesTotals[]> {
    const totals = await this.reportRepository.getManyProductTypeSalesTotals(
      this.toRange(period),
    );

    return [...totals].sort(
      (a, b) =>
        b.quantity - a.quantity ||
        b.totalRevenue - a.totalRevenue ||
        a.type.localeCompare(b.type),
    );
  }

  async getSalesBySeller(period: ReportPeriod): Promise<SellerSalesReport[]> {
    const totals = await this.reportRepository.getManySellerSalesTotals(
      this.toRange(period),
    );

    return totals
      .map((total: SellerSalesTotals) => ({
        ...total,
        averageTicket: this.averageTicket(total),
      }))
      .sort(
        (a, b) =>
          b.totalRevenue - a.totalRevenue ||
          b.salesCount - a.salesCount ||
          a.username.localeCompare(b.username),
      );
  }

  private toRange(period: ReportPeriod): ReportRange {
    if (isInvertedPeriod(period.from, period.to)) {
      throw new BadRequestException(
        'A data inicial não pode ser posterior à data final.',
      );
    }

    return toInclusiveDateRange(period.from, period.to);
  }

  private averageTicket(totals: SalesTotals): number {
    return fromCents(
      averageInCents(toCents(totals.totalRevenue), totals.salesCount),
    );
  }
}
