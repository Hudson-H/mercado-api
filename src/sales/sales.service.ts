import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/types/auth.types';
import { PaginatedResult } from '../common/types/pagination.types';
import { RoleName } from '../common/types/role.types';
import {
  isInvertedPeriod,
  toInclusiveDateRange,
} from '../common/utils/date-range.util';
import { fromCents, toCents } from '../common/utils/money.util';
import { InsufficientLotQuantityError } from '../inventory/entities/insufficient-lot-quantity.error';
import { InventoryService } from '../inventory/inventory.service';
import { Product } from '../products/entities/product.entity';
import type { ProductRepository } from '../products/repositories/products.repository';
import { PRODUCTS_REPOSITORY } from '../products/repositories/products.repository.token';
import { SaleItem } from './entities/sale-item.entity';
import { Sale } from './entities/sale.entity';
import type { SaleRepository } from './repositories/sales.repository';
import { SALES_REPOSITORY } from './repositories/sales.repository.token';
import {
  SaleFilters,
  SaleItemRequest,
  SaleItemWithdrawal,
} from './types/sale.types';

const FULL_ACCESS_ROLES: RoleName[] = ['ADMIN', 'MANAGER', 'FINANCIAL_ANALYST'];

const MAX_SAVE_ATTEMPTS = 2;

@Injectable()
export class SalesService {
  constructor(
    @Inject(SALES_REPOSITORY)
    private saleRepository: SaleRepository,
    @Inject(PRODUCTS_REPOSITORY)
    private productRepository: ProductRepository,
    private inventoryService: InventoryService,
  ) {}

  async createSale(
    requestedItems: SaleItemRequest[],
    sellerId: string,
  ): Promise<Sale> {
    const items: SaleItem[] = [];

    for (const [productId, quantity] of this.consolidateItems(requestedItems)) {
      const product = await this.findSellableProductOrFail(productId);

      const unitPriceInCents = toCents(product.price);

      items.push(
        new SaleItem({
          productId,
          productName: product.name,
          quantity,
          unitPrice: fromCents(unitPriceInCents),
          totalSalePrice: fromCents(unitPriceInCents * quantity),
        }),
      );
    }

    const totalInCents = items.reduce(
      (total, item) => total + toCents(item.totalSalePrice),
      0,
    );

    const sale = new Sale({
      userId: sellerId,
      totalSalePrice: fromCents(totalInCents),
      items,
    });

    return await this.saveSale(sale);
  }

  async listSales(
    take: number = 10,
    filters: SaleFilters,
    requester: AuthenticatedUser,
    cursor?: string,
  ): Promise<PaginatedResult<Sale>> {
    if (isInvertedPeriod(filters.from, filters.to)) {
      throw new BadRequestException(
        'A data inicial não pode ser posterior à data final.',
      );
    }

    const sales = await this.saleRepository.getManySalesPaginated(
      take,
      {
        period: toInclusiveDateRange(filters.from, filters.to),
        sellerId: this.canSeeAllSales(requester)
          ? filters.sellerId
          : requester.id,
      },
      cursor,
    );

    const hasNextPage = sales.length > take;

    const data = hasNextPage ? sales.slice(0, take) : sales;

    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].id! : null;

    return {
      data,
      nextCursor,
    };
  }

  async getSale(id: string, requester: AuthenticatedUser): Promise<Sale> {
    const sale = await this.saleRepository.getOneSaleById(id);

    if (
      !sale ||
      (!this.canSeeAllSales(requester) && sale.userId !== requester.id)
    ) {
      throw new NotFoundException('Venda não encontrada.');
    }

    return sale;
  }

  private async saveSale(sale: Sale, attempt: number = 1): Promise<Sale> {
    const withdrawals = await this.buildWithdrawals(sale.items);

    try {
      return await this.saleRepository.createSale(sale, withdrawals);
    } catch (error) {
      if (!(error instanceof InsufficientLotQuantityError)) {
        throw error;
      }

      if (attempt < MAX_SAVE_ATTEMPTS) {
        return await this.saveSale(sale, attempt + 1);
      }

      throw new ConflictException(
        'O estoque mudou durante o registro da venda. Tente novamente.',
      );
    }
  }

  private async buildWithdrawals(
    items: SaleItem[],
  ): Promise<SaleItemWithdrawal[]> {
    const withdrawals: SaleItemWithdrawal[] = [];

    for (const item of items) {
      withdrawals.push({
        productId: item.productId,
        lots: await this.inventoryService.buildWithdrawalPlan(
          item.productId,
          item.quantity,
        ),
      });
    }

    return withdrawals;
  }

  private consolidateItems(items: SaleItemRequest[]): Map<string, number> {
    const quantities = new Map<string, number>();

    for (const item of items) {
      quantities.set(
        item.productId,
        (quantities.get(item.productId) ?? 0) + item.quantity,
      );
    }

    return quantities;
  }

  private async findSellableProductOrFail(productId: string): Promise<Product> {
    const product = await this.productRepository.getOneProductById(productId);

    if (!product) {
      throw new NotFoundException(`Produto ${productId} não encontrado.`);
    }

    if (product.deletedAt) {
      throw new ConflictException(
        `O produto ${product.name} foi excluído e não pode ser vendido.`,
      );
    }

    return product;
  }

  private canSeeAllSales(requester: AuthenticatedUser): boolean {
    return FULL_ACCESS_ROLES.some((role) => requester.roles.includes(role));
  }
}
