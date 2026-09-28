import { DateRange } from '../../common/types/date-range.types';
import { WithdrawalPlanItem } from '../../inventory/types/inventory.types';
import { SaleItem } from '../entities/sale-item.entity';

export type SaleItemRequest = Pick<SaleItem, 'productId' | 'quantity'>;

export type SaleFilters = {
  from?: Date;
  to?: Date;
  sellerId?: string;
};

export type SaleQueryFilters = {
  period: DateRange;
  sellerId?: string;
};

export type SaleItemWithdrawal = {
  productId: string;
  lots: WithdrawalPlanItem[];
};
