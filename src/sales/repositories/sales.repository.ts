import { Sale } from '../entities/sale.entity';
import { SaleItemWithdrawal, SaleQueryFilters } from '../types/sale.types';

export interface SaleRepository {
  getOneSaleById(id: string): Promise<Sale | null>;

  getManySalesPaginated(
    take: number,
    filters: SaleQueryFilters,
    cursor?: string,
  ): Promise<Sale[] | []>;

  createSale(sale: Sale, withdrawals: SaleItemWithdrawal[]): Promise<Sale>;
}
