import { InsufficientLotQuantityError } from '../../src/inventory/entities/insufficient-lot-quantity.error';
import { PrismaService } from '../../src/prisma/prisma.service';
import { SaleItem } from '../../src/sales/entities/sale-item.entity';
import { Sale } from '../../src/sales/entities/sale.entity';
import { PrismaSalesRepository } from '../../src/sales/repositories/prisma-sales.repository';
import {
  createTestDatabase,
  TestDatabase,
  truncateAllTables,
} from '../support/database';
import { createLot, createProduct, createUser } from '../support/factories';

describe('PrismaSalesRepository (integração)', () => {
  let database: TestDatabase<PrismaSalesRepository>;
  let prisma: PrismaService;
  let repository: PrismaSalesRepository;

  beforeAll(async () => {
    database = await createTestDatabase(PrismaSalesRepository);
    prisma = database.prisma;
    repository = database.subject;
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await database.moduleRef.close();
  });

  it('desfaz a venda inteira, inclusive a baixa já feita em outro lote, quando um lote não tem saldo', async () => {
    const seller = await createUser(prisma);
    const rice = await createProduct(prisma, { price: 10 });
    const soap = await createProduct(prisma, { price: 5 });
    const riceLot = await createLot(prisma, rice.id, 10);
    const soapLot = await createLot(prisma, soap.id, 3);

    await prisma.inventory.update({
      where: { id: soapLot.id },
      data: { quantity: 1 },
    });

    const sale = new Sale({
      userId: seller.id,
      totalSalePrice: 35,
      items: [
        new SaleItem({
          productId: rice.id,
          quantity: 2,
          unitPrice: 10,
          totalSalePrice: 20,
        }),
        new SaleItem({
          productId: soap.id,
          quantity: 3,
          unitPrice: 5,
          totalSalePrice: 15,
        }),
      ],
    });

    await expect(
      repository.createSale(sale, [
        {
          productId: rice.id,
          lots: [{ inventoryId: riceLot.id, quantity: 2 }],
        },
        {
          productId: soap.id,
          lots: [{ inventoryId: soapLot.id, quantity: 3 }],
        },
      ]),
    ).rejects.toThrow(InsufficientLotQuantityError);

    expect(await prisma.sales.count()).toBe(0);
    expect(await prisma.saleItems.count()).toBe(0);
    expect(await prisma.inventoryMovements.count()).toBe(0);
    expect(
      await prisma.inventory.findUniqueOrThrow({ where: { id: riceLot.id } }),
    ).toMatchObject({ quantity: 10 });
    expect(
      await prisma.inventory.findUniqueOrThrow({ where: { id: soapLot.id } }),
    ).toMatchObject({ quantity: 1 });
  });

  it('aceita só uma de duas vendas simultâneas que disputam o mesmo lote e nunca deixa saldo negativo', async () => {
    const seller = await createUser(prisma);
    const rice = await createProduct(prisma, { price: 10 });
    const lot = await createLot(prisma, rice.id, 5);

    const sellFourUnits = () =>
      repository.createSale(
        new Sale({
          userId: seller.id,
          totalSalePrice: 40,
          items: [
            new SaleItem({
              productId: rice.id,
              quantity: 4,
              unitPrice: 10,
              totalSalePrice: 40,
            }),
          ],
        }),
        [{ productId: rice.id, lots: [{ inventoryId: lot.id, quantity: 4 }] }],
      );

    const results = await Promise.allSettled([
      sellFourUnits(),
      sellFourUnits(),
    ]);

    const fulfilled = results.filter(
      (result): result is PromiseFulfilledResult<Sale> =>
        result.status === 'fulfilled',
    );
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(InsufficientLotQuantityError);

    expect(
      await prisma.inventory.findUniqueOrThrow({ where: { id: lot.id } }),
    ).toMatchObject({ quantity: 1 });

    const createdSale = fulfilled[0].value;

    expect(createdSale.totalSalePrice).toBe(40);
    expect(createdSale.items).toHaveLength(1);
    expect(createdSale.items[0]).toMatchObject({
      productId: rice.id,
      productName: rice.name,
      quantity: 4,
      unitPrice: 10,
      totalSalePrice: 40,
    });

    expect(await prisma.sales.count()).toBe(1);
    expect(await prisma.saleItems.count()).toBe(1);
    expect(await prisma.inventoryMovements.findMany()).toEqual([
      expect.objectContaining({
        inventoryId: lot.id,
        productId: rice.id,
        userId: seller.id,
        saleItemId: createdSale.items[0].id,
        type: 'SALE',
        quantity: 4,
      }),
    ]);
  });
});
