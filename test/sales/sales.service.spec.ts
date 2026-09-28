import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthenticatedUser } from '../../src/auth/types/auth.types';
import { InsufficientLotQuantityError } from '../../src/inventory/entities/insufficient-lot-quantity.error';
import { InventoryService } from '../../src/inventory/inventory.service';
import { Product } from '../../src/products/entities/product.entity';
import { ProductRepository } from '../../src/products/repositories/products.repository';
import { PRODUCTS_REPOSITORY } from '../../src/products/repositories/products.repository.token';
import { SaleItem } from '../../src/sales/entities/sale-item.entity';
import { Sale } from '../../src/sales/entities/sale.entity';
import { SaleRepository } from '../../src/sales/repositories/sales.repository';
import { SALES_REPOSITORY } from '../../src/sales/repositories/sales.repository.token';
import { SalesService } from '../../src/sales/sales.service';

describe('SalesService', () => {
  let service: SalesService;
  let saleRepository: jest.Mocked<SaleRepository>;
  let productRepository: jest.Mocked<ProductRepository>;
  let inventoryService: jest.Mocked<
    Pick<InventoryService, 'buildWithdrawalPlan'>
  >;

  const rice = new Product({
    id: 'rice-id',
    name: 'Arroz',
    price: 25.9,
    type: 'FOOD',
  });

  const candy = new Product({
    id: 'candy-id',
    name: 'Bala',
    price: 0.1,
    type: 'FOOD',
  });

  const deletedProduct = new Product({
    id: 'deleted-id',
    name: 'Sabão',
    price: 4.5,
    type: 'CLEANING',
    deletedAt: new Date('2026-09-01T12:00:00Z'),
  });

  const seller: AuthenticatedUser = {
    id: 'seller-id',
    email: 'vendedor@mercado.com',
    roles: ['SELLER'],
  };

  const sellerManager: AuthenticatedUser = {
    id: 'seller-manager-id',
    email: 'gerente@mercado.com',
    roles: ['SELLER', 'MANAGER'],
  };

  const analyst: AuthenticatedUser = {
    id: 'analyst-id',
    email: 'analista@mercado.com',
    roles: ['FINANCIAL_ANALYST'],
  };

  const products = [rice, candy, deletedProduct];

  const sale = (id: string, userId: string) =>
    new Sale({
      id,
      userId,
      date: new Date('2026-09-20T15:00:00Z'),
      totalSalePrice: 25.9,
      items: [
        new SaleItem({
          id: `${id}-item`,
          saleId: id,
          productId: 'rice-id',
          productName: 'Arroz',
          quantity: 1,
          unitPrice: 25.9,
          totalSalePrice: 25.9,
        }),
      ],
    });

  beforeEach(async () => {
    saleRepository = {
      getOneSaleById: jest.fn(),
      getManySalesPaginated: jest.fn(),
      createSale: jest.fn(),
    };

    productRepository = {
      getOneProductById: jest.fn(),
      getOneProductStockById: jest.fn(),
      getManyProductsPaginated: jest.fn(),
      createProduct: jest.fn(),
      updateProduct: jest.fn(),
      deleteProduct: jest.fn(),
    };

    inventoryService = {
      buildWithdrawalPlan: jest.fn(),
    };

    productRepository.getOneProductById.mockImplementation((id) =>
      Promise.resolve(products.find((product) => product.id === id) ?? null),
    );

    inventoryService.buildWithdrawalPlan.mockImplementation(
      (productId, quantity) =>
        Promise.resolve([{ inventoryId: `${productId}-lot`, quantity }]),
    );

    saleRepository.createSale.mockImplementation((newSale) =>
      Promise.resolve(newSale),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: SALES_REPOSITORY, useValue: saleRepository },
        { provide: PRODUCTS_REPOSITORY, useValue: productRepository },
        { provide: InventoryService, useValue: inventoryService },
      ],
    }).compile();

    service = module.get<SalesService>(SalesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createSale', () => {
    it('consolida produtos repetidos em um item', async () => {
      const result = await service.createSale(
        [
          { productId: 'rice-id', quantity: 1 },
          { productId: 'candy-id', quantity: 2 },
          { productId: 'rice-id', quantity: 2 },
        ],
        seller.id,
      );

      expect(result.items).toHaveLength(2);
      expect(result.items).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ productId: 'rice-id', quantity: 3 }),
          expect.objectContaining({ productId: 'candy-id', quantity: 2 }),
        ]),
      );
    });

    it('calcula os totais a partir do preço do cadastro', async () => {
      const result = await service.createSale(
        [
          { productId: 'rice-id', quantity: 2 },
          { productId: 'candy-id', quantity: 3 },
        ],
        seller.id,
      );

      expect(result.items).toEqual([
        expect.objectContaining({
          productId: 'rice-id',
          unitPrice: 25.9,
          totalSalePrice: 51.8,
        }),
        expect.objectContaining({
          productId: 'candy-id',
          unitPrice: 0.1,
          totalSalePrice: 0.3,
        }),
      ]);
      expect(result.totalSalePrice).toBe(52.1);
    });

    it('usa o usuário autenticado como vendedor', async () => {
      await service.createSale(
        [{ productId: 'rice-id', quantity: 1 }],
        seller.id,
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.createSale).toHaveBeenCalledWith(
        expect.objectContaining({ userId: seller.id }),
        expect.any(Array),
      );
    });

    it('repassa ao repositório a venda calculada e os planos de baixa', async () => {
      inventoryService.buildWithdrawalPlan.mockResolvedValueOnce([
        { inventoryId: 'lot-1', quantity: 2 },
        { inventoryId: 'lot-2', quantity: 1 },
      ]);

      await service.createSale(
        [{ productId: 'rice-id', quantity: 3 }],
        seller.id,
      );

      expect(inventoryService.buildWithdrawalPlan).toHaveBeenCalledWith(
        'rice-id',
        3,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.createSale).toHaveBeenCalledWith(
        expect.objectContaining({ totalSalePrice: 77.7 }),
        [
          {
            productId: 'rice-id',
            lots: [
              { inventoryId: 'lot-1', quantity: 2 },
              { inventoryId: 'lot-2', quantity: 1 },
            ],
          },
        ],
      );
    });

    it('lança NotFoundException para produto inexistente', async () => {
      await expect(
        service.createSale(
          [
            { productId: 'rice-id', quantity: 1 },
            { productId: 'missing-id', quantity: 1 },
          ],
          seller.id,
        ),
      ).rejects.toThrow(NotFoundException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.createSale).not.toHaveBeenCalled();
    });

    it('lança ConflictException para produto excluído', async () => {
      await expect(
        service.createSale(
          [
            { productId: 'rice-id', quantity: 1 },
            { productId: 'deleted-id', quantity: 1 },
          ],
          seller.id,
        ),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.createSale).not.toHaveBeenCalled();
    });

    it('lança ConflictException com o nome do produto quando falta saldo, sem chamar o repositório', async () => {
      inventoryService.buildWithdrawalPlan.mockRejectedValueOnce(
        new ConflictException(
          'Saldo insuficiente em estoque para o produto Arroz.',
        ),
      );

      await expect(
        service.createSale([{ productId: 'rice-id', quantity: 99 }], seller.id),
      ).rejects.toThrow(
        new ConflictException(
          'Saldo insuficiente em estoque para o produto Arroz.',
        ),
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.createSale).not.toHaveBeenCalled();
    });

    it('refaz o plano e grava quando o conflito de concorrência acontece uma vez', async () => {
      saleRepository.createSale.mockRejectedValueOnce(
        new InsufficientLotQuantityError('rice-id-lot'),
      );

      const result = await service.createSale(
        [{ productId: 'rice-id', quantity: 1 }],
        seller.id,
      );

      expect(result.userId).toBe(seller.id);

      expect(inventoryService.buildWithdrawalPlan).toHaveBeenCalledTimes(2);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.createSale).toHaveBeenCalledTimes(2);
    });

    it('lança ConflictException quando o repositório sinaliza conflito de concorrência novamente', async () => {
      saleRepository.createSale.mockRejectedValue(
        new InsufficientLotQuantityError('rice-id-lot'),
      );

      await expect(
        service.createSale([{ productId: 'rice-id', quantity: 1 }], seller.id),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.createSale).toHaveBeenCalledTimes(2);
    });
  });

  describe('listSales', () => {
    it('SELLER lista só as próprias vendas, mesmo pedindo outro vendedor', async () => {
      saleRepository.getManySalesPaginated.mockResolvedValue([]);

      await service.listSales(10, { sellerId: 'other-seller-id' }, seller);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.getManySalesPaginated).toHaveBeenCalledWith(
        10,
        expect.objectContaining({ sellerId: seller.id }),
        undefined,
      );
    });

    it('SELLER que também é MANAGER lista todas', async () => {
      saleRepository.getManySalesPaginated.mockResolvedValue([]);

      await service.listSales(10, {}, sellerManager);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.getManySalesPaginated).toHaveBeenCalledWith(
        10,
        expect.objectContaining({ sellerId: undefined }),
        undefined,
      );
    });

    it('filtra pelo vendedor informado para quem vê todas', async () => {
      saleRepository.getManySalesPaginated.mockResolvedValue([]);

      await service.listSales(10, { sellerId: 'seller-id' }, analyst);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.getManySalesPaginated).toHaveBeenCalledWith(
        10,
        expect.objectContaining({ sellerId: 'seller-id' }),
        undefined,
      );
    });

    it('considera o período do início de from ao fim de to', async () => {
      saleRepository.getManySalesPaginated.mockResolvedValue([]);

      await service.listSales(
        10,
        { from: new Date('2026-09-01'), to: new Date('2026-09-30') },
        analyst,
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(saleRepository.getManySalesPaginated).toHaveBeenCalledWith(
        10,
        expect.objectContaining({
          period: {
            gte: new Date('2026-09-01T00:00:00.000Z'),
            lt: new Date('2026-10-01T00:00:00.000Z'),
          },
        }),
        undefined,
      );
    });

    it('lança BadRequestException quando from é posterior a to', async () => {
      await expect(
        service.listSales(
          10,
          { from: new Date('2026-09-30'), to: new Date('2026-09-01') },
          analyst,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('devolve nextCursor quando há próxima página', async () => {
      saleRepository.getManySalesPaginated.mockResolvedValue([
        sale('sale-1', seller.id),
        sale('sale-2', seller.id),
        sale('sale-3', seller.id),
      ]);

      const result = await service.listSales(2, {}, analyst);

      expect(result.data).toHaveLength(2);
      expect(result.nextCursor).toBe('sale-2');
    });
  });

  describe('getSale', () => {
    it('devolve a venda com itens para o próprio vendedor', async () => {
      saleRepository.getOneSaleById.mockResolvedValue(
        sale('sale-1', seller.id),
      );

      const result = await service.getSale('sale-1', seller);

      expect(result.items[0].productName).toBe('Arroz');
    });

    it('SELLER não vê venda de outro vendedor', async () => {
      saleRepository.getOneSaleById.mockResolvedValue(
        sale('sale-1', 'other-seller-id'),
      );

      await expect(service.getSale('sale-1', seller)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('FINANCIAL_ANALYST vê venda de qualquer vendedor', async () => {
      saleRepository.getOneSaleById.mockResolvedValue(
        sale('sale-1', 'other-seller-id'),
      );

      await expect(service.getSale('sale-1', analyst)).resolves.toBeInstanceOf(
        Sale,
      );
    });

    it('lança NotFoundException para venda inexistente', async () => {
      saleRepository.getOneSaleById.mockResolvedValue(null);

      await expect(service.getSale('missing-id', analyst)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
