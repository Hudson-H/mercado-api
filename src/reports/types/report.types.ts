import { DateRange } from '../../common/types/date-range.types';
import { ProductType } from '../../products/entities/product.entity';

export type ReportGroupBy = 'day' | 'month';

export type ReportRange = Required<DateRange>;

export type ProductSalesFilters = {
  type?: ProductType;
  limit?: number;
};

export type SalesTotals = {
  totalRevenue: number;
  salesCount: number;
};

export type SalesPeriodTotals = SalesTotals & {
  period: Date;
};

export type ProductSalesTotals = {
  productId: string;
  name: string;
  type: ProductType;
  quantity: number;
  totalRevenue: number;
};

export type ProductTypeSalesTotals = Pick<
  ProductSalesTotals,
  'type' | 'quantity' | 'totalRevenue'
>;

export type SellerSalesTotals = SalesTotals & {
  userId: string;
  username: string;
  deletedAt: Date | null;
};

export type SalesSummaryPoint = SalesTotals & {
  period: string;
  averageTicket: number;
};

export type SalesSummary = SalesTotals & {
  averageTicket: number;
  series: SalesSummaryPoint[];
};

export type SellerSalesReport = SellerSalesTotals & {
  averageTicket: number;
};
