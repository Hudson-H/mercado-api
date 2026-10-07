import { randomUUID } from 'node:crypto';
import {
  Products,
  Roles,
  Sales,
  Users,
} from '../../prisma/generated/prisma/client';
import { fromCents, toCents } from '../../src/common/utils/money.util';
import { PrismaService } from '../../src/prisma/prisma.service';
import { ProductType } from '../../src/products/entities/product.entity';

type UserOverrides = {
  username?: string;
  deletedAt?: Date | null;
  roleIds?: string[];
};

export async function createUser(
  prisma: PrismaService,
  overrides: UserOverrides = {},
): Promise<Users> {
  const suffix = randomUUID();

  return await prisma.users.create({
    data: {
      username: overrides.username ?? `usuario-${suffix}`,
      email: `${suffix}@email.com`,
      password: 'hash-da-senha',
      deletedAt: overrides.deletedAt ?? null,
      userRoles: {
        create: (overrides.roleIds ?? []).map((roleId) => ({ roleId })),
      },
    },
  });
}

export async function createRole(
  prisma: PrismaService,
  name: string,
): Promise<Roles> {
  return await prisma.roles.create({
    data: { name, description: name },
  });
}

type ProductOverrides = {
  name?: string;
  price?: number;
  type?: ProductType;
  deletedAt?: Date | null;
};

export async function createProduct(
  prisma: PrismaService,
  overrides: ProductOverrides = {},
): Promise<Products> {
  return await prisma.products.create({
    data: {
      name: overrides.name ?? `produto-${randomUUID()}`,
      price: overrides.price ?? 10,
      type: overrides.type ?? 'FOOD',
      deletedAt: overrides.deletedAt ?? null,
    },
  });
}

export async function createLot(
  prisma: PrismaService,
  productId: string,
  quantity: number,
  purchaseDate: Date = new Date('2026-01-01'),
) {
  return await prisma.inventory.create({
    data: { productId, quantity, purchaseDate },
  });
}

type SaleRecordItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
};

export async function createSaleRecord(
  prisma: PrismaService,
  userId: string,
  date: Date,
  items: SaleRecordItem[],
): Promise<Sales> {
  const itemsInCents = items.map((item) => ({
    ...item,
    totalInCents: toCents(item.unitPrice) * item.quantity,
  }));

  const totalInCents = itemsInCents.reduce(
    (total, item) => total + item.totalInCents,
    0,
  );

  return await prisma.sales.create({
    data: {
      userId,
      date,
      totalSalePrice: fromCents(totalInCents),
      saleItems: {
        create: itemsInCents.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalSalePrice: fromCents(item.totalInCents),
        })),
      },
    },
  });
}
