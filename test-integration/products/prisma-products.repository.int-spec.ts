import { Products } from '../../prisma/generated/prisma/client';
import { PrismaService } from '../../src/prisma/prisma.service';
import { Product } from '../../src/products/entities/product.entity';
import { ProductsService } from '../../src/products/products.service';
import { PrismaProductsRepository } from '../../src/products/repositories/prisma-products.repository';
import { PRODUCTS_REPOSITORY } from '../../src/products/repositories/products.repository.token';
import {
  createTestDatabase,
  TestDatabase,
  truncateAllTables,
} from '../support/database';
import { createProduct } from '../support/factories';

describe('PrismaProductsRepository (integração)', () => {
  let database: TestDatabase<PrismaProductsRepository>;
  let prisma: PrismaService;
  let repository: PrismaProductsRepository;
  let service: ProductsService;

  beforeAll(async () => {
    database = await createTestDatabase(PrismaProductsRepository, {
      providers: [
        ProductsService,
        { provide: PRODUCTS_REPOSITORY, useExisting: PrismaProductsRepository },
      ],
    });
    prisma = database.prisma;
    repository = database.subject;
    service = database.moduleRef.get(ProductsService);
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await database.moduleRef.close();
  });

  it('exclui logicamente: some da listagem padrão, aparece com inativos e continua acessível por id', async () => {
    const rice = await createProduct(prisma, { price: 12.9 });
    const beans = await createProduct(prisma);
    const deletedAt = new Date('2026-10-03T12:00:00Z');

    await repository.deleteProduct(rice.id, deletedAt);

    const activeIds = (
      await repository.getManyProductsPaginated(10, { includeInactive: false })
    ).map((product: Product) => product.id);
    const allIds = (
      await repository.getManyProductsPaginated(10, { includeInactive: true })
    ).map((product: Product) => product.id);

    expect(activeIds).toEqual([beans.id]);
    expect(allIds).toHaveLength(2);
    expect(allIds).toContain(rice.id);
    expect(await repository.getOneProductById(rice.id)).toMatchObject({
      id: rice.id,
      price: 12.9,
      deletedAt,
    });
  });

  it('percorre todas as páginas sem repetir nem pular produtos quando o cursor é excluído entre uma página e outra (B5)', async () => {
    const products: Products[] = [];
    for (let index = 0; index < 7; index++) {
      products.push(await createProduct(prisma, { name: `produto-${index}` }));
    }

    const firstPage = await service.listProducts(2);
    const seenIds = firstPage.data.map((product) => product.id);

    await repository.deleteProduct(firstPage.nextCursor!, new Date());

    let cursor = firstPage.nextCursor;
    while (cursor) {
      const page = await service.listProducts(
        2,
        { includeInactive: false },
        cursor,
      );
      seenIds.push(...page.data.map((product) => product.id));
      cursor = page.nextCursor;
    }

    expect(seenIds).toHaveLength(new Set(seenIds).size);
    expect([...seenIds].sort()).toEqual(
      products.map((product) => product.id).sort(),
    );
  });
});
