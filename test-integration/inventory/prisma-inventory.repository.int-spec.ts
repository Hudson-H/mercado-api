import { InsufficientLotQuantityError } from '../../src/inventory/entities/insufficient-lot-quantity.error';
import { InventoryLot } from '../../src/inventory/entities/inventory-lot.entity';
import { InventoryMovement } from '../../src/inventory/entities/inventory-movement.entity';
import { PrismaInventoryRepository } from '../../src/inventory/repositories/prisma-inventory.repository';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  createTestDatabase,
  TestDatabase,
  truncateAllTables,
} from '../support/database';
import { createLot, createProduct, createUser } from '../support/factories';

describe('PrismaInventoryRepository (integração)', () => {
  let database: TestDatabase<PrismaInventoryRepository>;
  let prisma: PrismaService;
  let repository: PrismaInventoryRepository;

  beforeAll(async () => {
    database = await createTestDatabase(PrismaInventoryRepository);
    prisma = database.prisma;
    repository = database.subject;
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await database.moduleRef.close();
  });

  it('não aplica nenhum ajuste do lote quando um deles deixaria saldo negativo', async () => {
    const user = await createUser(prisma);
    const product = await createProduct(prisma);
    const firstLot = await createLot(prisma, product.id, 5);
    const secondLot = await createLot(prisma, product.id, 2);

    const adjustment = (inventoryId: string, quantity: number) =>
      new InventoryMovement({
        inventoryId,
        productId: product.id,
        userId: user.id,
        type: 'ADJUSTMENT_OUT',
        quantity,
        reason: 'Avaria',
      });

    await expect(
      repository.createInventoryMovements([
        adjustment(firstLot.id, 3),
        adjustment(secondLot.id, 5),
      ]),
    ).rejects.toThrow(InsufficientLotQuantityError);

    expect(
      await prisma.inventory.findUniqueOrThrow({ where: { id: firstLot.id } }),
    ).toMatchObject({ quantity: 5 });
    expect(
      await prisma.inventory.findUniqueOrThrow({ where: { id: secondLot.id } }),
    ).toMatchObject({ quantity: 2 });
    expect(await prisma.inventoryMovements.count()).toBe(0);
  });

  it('devolve os lotes disponíveis em ordem FIFO, sem lote zerado e com a data de compra à meia-noite UTC', async () => {
    const user = await createUser(prisma);
    const product = await createProduct(prisma);

    const entry = (quantity: number, purchaseDate: string) =>
      repository.createInventoryLot(
        new InventoryLot({
          productId: product.id,
          quantity,
          purchaseDate: new Date(purchaseDate),
        }),
        user.id,
      );

    await entry(0, '2026-01-01');
    const firstOfFebruary = await entry(3, '2026-02-01');
    const secondOfFebruary = await entry(4, '2026-02-01');
    const january = await entry(2, '2026-01-15');

    const lots = await repository.getManyAvailableInventoryLotsByProductId(
      product.id,
    );

    expect(lots.map((lot: InventoryLot) => lot.id)).toEqual([
      january.id,
      firstOfFebruary.id,
      secondOfFebruary.id,
    ]);
    expect(
      lots.map((lot: InventoryLot) => lot.purchaseDate.toISOString()),
    ).toEqual([
      '2026-01-15T00:00:00.000Z',
      '2026-02-01T00:00:00.000Z',
      '2026-02-01T00:00:00.000Z',
    ]);
  });
});
