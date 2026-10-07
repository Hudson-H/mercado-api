import { toInclusiveDateRange } from '../../src/common/utils/date-range.util';
import { toCents } from '../../src/common/utils/money.util';
import { PrismaService } from '../../src/prisma/prisma.service';
import { PrismaReportsRepository } from '../../src/reports/repositories/prisma-reports.repository';
import {
  createTestDatabase,
  TestDatabase,
  truncateAllTables,
} from '../support/database';
import {
  createProduct,
  createSaleRecord,
  createUser,
} from '../support/factories';

const SESSION_TIME_ZONE = 'America/Sao_Paulo';

function sumInCents<T>(rows: T[], value: (row: T) => number): number {
  return rows.reduce((total, row) => total + toCents(value(row)), 0);
}

function sum<T>(rows: T[], value: (row: T) => number): number {
  return rows.reduce((total, row) => total + value(row), 0);
}

describe('PrismaReportsRepository (integração)', () => {
  let database: TestDatabase<PrismaReportsRepository>;
  let prisma: PrismaService;
  let repository: PrismaReportsRepository;

  beforeAll(async () => {
    database = await createTestDatabase(PrismaReportsRepository, {
      sessionTimeZone: SESSION_TIME_ZONE,
    });
    prisma = database.prisma;
    repository = database.subject;
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await database.moduleRef.close();
  });

  it('respeita o dia em UTC nas fronteiras do período mesmo com a sessão em outro fuso', async () => {
    const [{ TimeZone }] = await prisma.$queryRaw<
      { TimeZone: string }[]
    >`SHOW TIME ZONE`;
    expect(TimeZone).toBe(SESSION_TIME_ZONE);

    const seller = await createUser(prisma);
    const product = await createProduct(prisma, { type: 'FOOD' });

    const sellOneUnitAt = (date: string, unitPrice: number) =>
      createSaleRecord(prisma, seller.id, new Date(date), [
        { productId: product.id, quantity: 1, unitPrice },
      ]);

    await sellOneUnitAt('2026-09-30T23:59:59Z', 1);
    await sellOneUnitAt('2026-10-01T00:00:00Z', 2);
    await sellOneUnitAt('2026-10-01T23:59:59Z', 4);
    await sellOneUnitAt('2026-10-02T00:00:00Z', 8);

    const range = toInclusiveDateRange(
      new Date('2026-10-01'),
      new Date('2026-10-01'),
    );

    expect(await repository.getSalesTotals(range)).toEqual({
      totalRevenue: 6,
      salesCount: 2,
    });
    expect(await repository.getManySalesTotalsByPeriod(range, 'day')).toEqual([
      {
        period: new Date('2026-10-01T00:00:00Z'),
        totalRevenue: 6,
        salesCount: 2,
      },
    ]);
    expect(await repository.getManyProductTypeSalesTotals(range)).toEqual([
      { type: 'FOOD', quantity: 2, totalRevenue: 6 },
    ]);
  });

  it('chega aos mesmos totais em todos os relatórios, incluindo produto e vendedor excluídos', async () => {
    const ana = await createUser(prisma, { username: 'ana' });
    const bruno = await createUser(prisma, {
      username: 'bruno',
      deletedAt: new Date('2026-10-04T10:00:00Z'),
    });

    const rice = await createProduct(prisma, { price: 2.5, type: 'FOOD' });
    const juice = await createProduct(prisma, {
      price: 7.9,
      type: 'BEVERAGE',
    });
    const soap = await createProduct(prisma, {
      price: 3.33,
      type: 'HYGIENE',
      deletedAt: new Date('2026-10-04T10:00:00Z'),
    });
    const detergent = await createProduct(prisma, {
      price: 4.15,
      type: 'CLEANING',
    });

    await createSaleRecord(prisma, ana.id, new Date('2026-10-01T12:00:00Z'), [
      { productId: rice.id, quantity: 3, unitPrice: 2.5 },
      { productId: juice.id, quantity: 1, unitPrice: 7.9 },
    ]);
    await createSaleRecord(prisma, ana.id, new Date('2026-10-02T15:30:00Z'), [
      { productId: soap.id, quantity: 2, unitPrice: 3.33 },
    ]);
    await createSaleRecord(prisma, bruno.id, new Date('2026-10-02T09:00:00Z'), [
      { productId: juice.id, quantity: 2, unitPrice: 7.9 },
      { productId: detergent.id, quantity: 1, unitPrice: 4.15 },
    ]);
    await createSaleRecord(prisma, bruno.id, new Date('2026-10-03T18:00:00Z'), [
      { productId: rice.id, quantity: 1, unitPrice: 2.5 },
      { productId: soap.id, quantity: 1, unitPrice: 3.33 },
    ]);
    await createSaleRecord(prisma, ana.id, new Date('2026-10-05T12:00:00Z'), [
      { productId: juice.id, quantity: 10, unitPrice: 7.9 },
    ]);

    const range = toInclusiveDateRange(
      new Date('2026-10-01'),
      new Date('2026-10-03'),
    );

    const totals = await repository.getSalesTotals(range);
    const series = await repository.getManySalesTotalsByPeriod(range, 'day');
    const byType = await repository.getManyProductTypeSalesTotals(range);
    const byProduct = await repository.getManyProductSalesTotals(range);
    const bySeller = await repository.getManySellerSalesTotals(range);

    const expectedRevenueInCents = 4784;
    const expectedSalesCount = 4;
    const expectedQuantity = 11;

    expect(toCents(totals.totalRevenue)).toBe(expectedRevenueInCents);
    expect(sumInCents(series, (row) => row.totalRevenue)).toBe(
      expectedRevenueInCents,
    );
    expect(sumInCents(byType, (row) => row.totalRevenue)).toBe(
      expectedRevenueInCents,
    );
    expect(sumInCents(byProduct, (row) => row.totalRevenue)).toBe(
      expectedRevenueInCents,
    );
    expect(sumInCents(bySeller, (row) => row.totalRevenue)).toBe(
      expectedRevenueInCents,
    );

    expect(totals.salesCount).toBe(expectedSalesCount);
    expect(sum(series, (row) => row.salesCount)).toBe(expectedSalesCount);
    expect(sum(bySeller, (row) => row.salesCount)).toBe(expectedSalesCount);

    expect(sum(byType, (row) => row.quantity)).toBe(expectedQuantity);
    expect(sum(byProduct, (row) => row.quantity)).toBe(expectedQuantity);

    expect(series).toHaveLength(3);
    expect(byProduct).toContainEqual(
      expect.objectContaining({ productId: soap.id, quantity: 3 }),
    );
    expect(bySeller).toContainEqual(
      expect.objectContaining({
        userId: bruno.id,
        username: 'bruno',
        deletedAt: bruno.deletedAt,
      }),
    );
  });
});
