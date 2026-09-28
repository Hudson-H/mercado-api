import { ProductType } from '../../products/entities/product.entity';
import {
  ProductSalesTotals,
  ProductTypeSalesTotals,
  ReportGroupBy,
  ReportRange,
  SalesPeriodTotals,
  SalesTotals,
  SellerSalesTotals,
} from '../types/report.types';

export interface ReportRepository {
  getSalesTotals(range: ReportRange): Promise<SalesTotals>;

  getManySalesTotalsByPeriod(
    range: ReportRange,
    groupBy: ReportGroupBy,
  ): Promise<SalesPeriodTotals[] | []>;

  getManyProductSalesTotals(
    range: ReportRange,
    type?: ProductType,
  ): Promise<ProductSalesTotals[] | []>;

  getManyProductTypeSalesTotals(
    range: ReportRange,
  ): Promise<ProductTypeSalesTotals[] | []>;

  getManySellerSalesTotals(
    range: ReportRange,
  ): Promise<SellerSalesTotals[] | []>;
}
