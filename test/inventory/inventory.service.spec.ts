import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { InsufficientLotQuantityError } from '../../src/inventory/entities/insufficient-lot-quantity.error';
import { InventoryLot } from '../../src/inventory/entities/inventory-lot.entity';
import { InventoryMovement } from '../../src/inventory/entities/inventory-movement.entity';
import { InventoryService } from '../../src/inventory/inventory.service';
import { InventoryRepository } from '../../src/inventory/repositories/inventory.repository';
import { INVENTORY_REPOSITORY } from '../../src/inventory/repositories/inventory.repository.token';
import { Product } from '../../src/products/entities/product.entity';
import { ProductRepository } from '../../src/products/repositories/products.repository';
import { PRODUCTS_REPOSITORY } from '../../src/products/repositories/products.repository.token';

describe('InventoryService', () => {
  let service: InventoryService;
  let inventoryRepository: jest.Mocked<InventoryRepository>;
  let productRepository: jest.Mocked<ProductRepository>;

  const activeProduct = new Product({
    id: 'product-id',
    name: 'Arroz',
    price: 25.9,
    type: 'FOOD',
  });

  const deletedProduct = new Product({
    id: 'product-id',
    name: 'Arroz',
    price: 25.9,
    type: 'FOOD',
    deletedAt: new Date('2026-09-01T12:00:00Z'),
  });

  const lot = (
    id: string,
    quantity: number,
    purchaseDate: string,
    createdAt: string = '2026-09-01T00:00:00Z',
    productId: string = 'product-id',
  ) =>
    new InventoryLot({
      id,
      productId,
      quantity,
      purchaseDate: new Date(purchaseDate),
      createdAt: new Date(createdAt),
    });

  beforeEach(async () => {
    inventoryRepository = {
      getOneInventoryLotById: jest.fn(),
      getManyInventoryLotsByProductId: jest.fn(),
      getManyAvailableInventoryLotsByProductId: jest.fn(),
      getManyProductStocksPaginated: jest.fn(),
      getManyInventoryMovementsPaginated: jest.fn(),
      createInventoryLot: jest.fn(),
      createInventoryMovements: jest.fn(),
    };

    productRepository = {
      getOneProductById: jest.fn(),
      getOneProductStockById: jest.fn(),
      getManyProductsPaginated: jest.fn(),
      createProduct: jest.fn(),
      updateProduct: jest.fn(),
      deleteProduct: jest.fn(),
    };

    inventoryRepository.createInventoryMovements.mockImplementation(
      (movements) => Promise.resolve(movements),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        { provide: INVENTORY_REPOSITORY, useValue: inventoryRepository },
        { provide: PRODUCTS_REPOSITORY, useValue: productRepository },
      ],
    }).compile();

    service = module.get<InventoryService>(InventoryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createEntry', () => {
    const newLot = (purchaseDate: Date = new Date('2026-09-20')) =>
      new InventoryLot({ productId: 'product-id', quantity: 10, purchaseDate });

    it('registra a entrada com o usuário autenticado', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.createInventoryLot.mockImplementation((entry) =>
        Promise.resolve(entry),
      );

      await service.createEntry(newLot(), 'user-id');

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(inventoryRepository.createInventoryLot).toHaveBeenCalledWith(
        expect.objectContaining({ productId: 'product-id', quantity: 10 }),
        'user-id',
      );
    });

    it('lança NotFoundException para produto inexistente', async () => {
      productRepository.getOneProductById.mockResolvedValue(null);

      await expect(service.createEntry(newLot(), 'user-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('lança ConflictException para produto excluído', async () => {
      productRepository.getOneProductById.mockResolvedValue(deletedProduct);

      await expect(service.createEntry(newLot(), 'user-id')).rejects.toThrow(
        ConflictException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(inventoryRepository.createInventoryLot).not.toHaveBeenCalled();
    });

    it('lança BadRequestException para purchaseDate futura', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await expect(
        service.createEntry(newLot(tomorrow), 'user-id'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('buildWithdrawalPlan', () => {
    it('consome primeiro o lote mais antigo', async () => {
      inventoryRepository.getManyAvailableInventoryLotsByProductId.mockResolvedValue(
        [lot('lot-new', 10, '2026-09-10'), lot('lot-old', 10, '2026-09-01')],
      );

      const plan = await service.buildWithdrawalPlan('product-id', 5);

      expect(plan).toEqual([{ inventoryId: 'lot-old', quantity: 5 }]);
    });

    it('desempata pela ordem de criação', async () => {
      inventoryRepository.getManyAvailableInventoryLotsByProductId.mockResolvedValue(
        [
          lot('lot-b', 10, '2026-09-01', '2026-09-02T10:00:00Z'),
          lot('lot-a', 10, '2026-09-01', '2026-09-02T08:00:00Z'),
        ],
      );

      const plan = await service.buildWithdrawalPlan('product-id', 5);

      expect(plan).toEqual([{ inventoryId: 'lot-a', quantity: 5 }]);
    });

    it('divide a baixa entre vários lotes', async () => {
      inventoryRepository.getManyAvailableInventoryLotsByProductId.mockResolvedValue(
        [
          lot('lot-1', 3, '2026-09-01'),
          lot('lot-2', 4, '2026-09-02'),
          lot('lot-3', 10, '2026-09-03'),
        ],
      );

      const plan = await service.buildWithdrawalPlan('product-id', 9);

      expect(plan).toEqual([
        { inventoryId: 'lot-1', quantity: 3 },
        { inventoryId: 'lot-2', quantity: 4 },
        { inventoryId: 'lot-3', quantity: 2 },
      ]);
    });

    it('lança ConflictException com o nome do produto quando o saldo não basta', async () => {
      inventoryRepository.getManyAvailableInventoryLotsByProductId.mockResolvedValue(
        [lot('lot-1', 3, '2026-09-01')],
      );
      productRepository.getOneProductById.mockResolvedValue(activeProduct);

      await expect(
        service.buildWithdrawalPlan('product-id', 5),
      ).rejects.toThrow('Saldo insuficiente em estoque para o produto Arroz.');
    });
  });

  describe('createAdjustment', () => {
    const adjustment = {
      productId: 'product-id',
      quantity: 4,
      reason: 'Avaria',
    };

    it('ajuste de entrada incrementa o lote informado', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.getOneInventoryLotById.mockResolvedValue(
        lot('lot-1', 3, '2026-09-01'),
      );

      await service.createAdjustment(
        { ...adjustment, direction: 'IN', inventoryId: 'lot-1' },
        'user-id',
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(inventoryRepository.createInventoryMovements).toHaveBeenCalledWith(
        [
          new InventoryMovement({
            inventoryId: 'lot-1',
            productId: 'product-id',
            userId: 'user-id',
            type: 'ADJUSTMENT_IN',
            quantity: 4,
            reason: 'Avaria',
          }),
        ],
      );
    });

    it('lança BadRequestException em ajuste de entrada sem inventoryId', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);

      await expect(
        service.createAdjustment({ ...adjustment, direction: 'IN' }, 'user-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('lança ConflictException em ajuste de entrada para produto excluído', async () => {
      productRepository.getOneProductById.mockResolvedValue(deletedProduct);
      inventoryRepository.getOneInventoryLotById.mockResolvedValue(
        lot('lot-1', 3, '2026-09-01'),
      );

      await expect(
        service.createAdjustment(
          { ...adjustment, direction: 'IN', inventoryId: 'lot-1' },
          'user-id',
        ),
      ).rejects.toThrow(ConflictException);
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        inventoryRepository.createInventoryMovements,
      ).not.toHaveBeenCalled();
    });

    it('ajuste de saída sem lote usa FIFO e gera uma movimentação por lote', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.getManyAvailableInventoryLotsByProductId.mockResolvedValue(
        [lot('lot-1', 3, '2026-09-01'), lot('lot-2', 10, '2026-09-02')],
      );

      const movements = await service.createAdjustment(
        { ...adjustment, direction: 'OUT' },
        'user-id',
      );

      expect(movements).toEqual([
        expect.objectContaining({
          inventoryId: 'lot-1',
          type: 'ADJUSTMENT_OUT',
          quantity: 3,
          reason: 'Avaria',
          userId: 'user-id',
        }),
        expect.objectContaining({
          inventoryId: 'lot-2',
          type: 'ADJUSTMENT_OUT',
          quantity: 1,
          reason: 'Avaria',
          userId: 'user-id',
        }),
      ]);
    });

    it('ajuste de saída com lote decrementa apenas aquele lote', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.getOneInventoryLotById.mockResolvedValue(
        lot('lot-2', 10, '2026-09-02'),
      );

      const movements = await service.createAdjustment(
        { ...adjustment, direction: 'OUT', inventoryId: 'lot-2' },
        'user-id',
      );

      expect(movements).toEqual([
        expect.objectContaining({ inventoryId: 'lot-2', quantity: 4 }),
      ]);
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        inventoryRepository.getManyAvailableInventoryLotsByProductId,
      ).not.toHaveBeenCalled();
    });

    it('lança ConflictException quando o lote não tem saldo para a saída', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.getOneInventoryLotById.mockResolvedValue(
        lot('lot-1', 3, '2026-09-01'),
      );

      await expect(
        service.createAdjustment(
          { ...adjustment, direction: 'OUT', inventoryId: 'lot-1' },
          'user-id',
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('lança NotFoundException para lote de outro produto', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.getOneInventoryLotById.mockResolvedValue(
        lot('lot-1', 3, '2026-09-01', undefined, 'other-product-id'),
      );

      await expect(
        service.createAdjustment(
          { ...adjustment, direction: 'OUT', inventoryId: 'lot-1' },
          'user-id',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('lança NotFoundException para produto inexistente', async () => {
      productRepository.getOneProductById.mockResolvedValue(null);

      await expect(
        service.createAdjustment(
          { ...adjustment, direction: 'OUT' },
          'user-id',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('permite ajuste de saída para produto excluído', async () => {
      productRepository.getOneProductById.mockResolvedValue(deletedProduct);
      inventoryRepository.getManyAvailableInventoryLotsByProductId.mockResolvedValue(
        [lot('lot-1', 10, '2026-09-01')],
      );

      const movements = await service.createAdjustment(
        { ...adjustment, direction: 'OUT' },
        'user-id',
      );

      expect(movements).toHaveLength(1);
    });

    it('lança ConflictException quando o saldo do lote muda durante a gravação', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.getOneInventoryLotById.mockResolvedValue(
        lot('lot-1', 10, '2026-09-01'),
      );
      inventoryRepository.createInventoryMovements.mockRejectedValue(
        new InsufficientLotQuantityError('lot-1'),
      );

      await expect(
        service.createAdjustment(
          { ...adjustment, direction: 'OUT', inventoryId: 'lot-1' },
          'user-id',
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('listProductStocks', () => {
    it('usa o id do último produto da página como cursor', async () => {
      inventoryRepository.getManyProductStocksPaginated.mockResolvedValue([
        { productId: 'product-1', name: 'A', stock: 1 },
        { productId: 'product-2', name: 'B', stock: 0 },
        { productId: 'product-3', name: 'C', stock: 5 },
      ]);

      const result = await service.listProductStocks(2);

      expect(result.data).toHaveLength(2);
      expect(result.nextCursor).toBe('product-2');
    });

    it('devolve nextCursor nulo na última página', async () => {
      inventoryRepository.getManyProductStocksPaginated.mockResolvedValue([
        { productId: 'product-1', name: 'A', stock: 1 },
      ]);

      const result = await service.listProductStocks(2);

      expect(result.nextCursor).toBeNull();
    });
  });

  describe('listProductLots', () => {
    it('devolve os lotes do produto', async () => {
      productRepository.getOneProductById.mockResolvedValue(activeProduct);
      inventoryRepository.getManyInventoryLotsByProductId.mockResolvedValue([
        lot('lot-1', 0, '2026-09-01'),
      ]);

      const lots = await service.listProductLots('product-id');

      expect(lots).toHaveLength(1);
    });

    it('lança NotFoundException para lotes de produto inexistente', async () => {
      productRepository.getOneProductById.mockResolvedValue(null);

      await expect(service.listProductLots('id-inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('listMovements', () => {
    const movement = (id: string) =>
      new InventoryMovement({
        id,
        inventoryId: 'lot-1',
        productId: 'product-id',
        userId: 'user-id',
        type: 'ENTRY',
        quantity: 1,
      });

    it('repassa os filtros productId e type ao repositório', async () => {
      inventoryRepository.getManyInventoryMovementsPaginated.mockResolvedValue(
        [],
      );

      await service.listMovements(
        10,
        { productId: 'product-id', type: 'SALE' },
        'cursor-id',
      );

      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        inventoryRepository.getManyInventoryMovementsPaginated,
      ).toHaveBeenCalledWith(
        10,
        { productId: 'product-id', type: 'SALE' },
        'cursor-id',
      );
    });

    it('devolve apenas os itens da página e o cursor do último deles', async () => {
      inventoryRepository.getManyInventoryMovementsPaginated.mockResolvedValue([
        movement('movement-1'),
        movement('movement-2'),
        movement('movement-3'),
      ]);

      const result = await service.listMovements(2);

      expect(result.data).toHaveLength(2);
      expect(result.nextCursor).toBe('movement-2');
    });
  });
});
