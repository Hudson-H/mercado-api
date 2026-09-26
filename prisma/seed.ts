import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from './generated/prisma/client';

const roles = [
  { name: 'ADMIN', description: 'Administrador do sistema' },
  { name: 'MANAGER', description: 'Gerente' },
  { name: 'HR_MANAGER', description: 'Gestor de recursos humanos' },
  { name: 'STOCK_CHECKER', description: 'Conferente' },
  { name: 'FINANCIAL_ANALYST', description: 'Analista financeiro' },
  { name: 'SELLER', description: 'Vendedor' },
];

const admin = {
  username: process.env.SEED_ADMIN_USERNAME ?? 'admin',
  email: process.env.SEED_ADMIN_EMAIL ?? 'admin@admin.com',
  password: process.env.SEED_ADMIN_PASSWORD ?? 'Abcd123&',
};

async function seedRoles(prisma: PrismaClient) {
  for (const role of roles) {
    await prisma.roles.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  console.log(`Roles criadas/atualizadas: ${roles.length}`);
}

async function seedFirstAdmin(prisma: PrismaClient) {
  let user = await prisma.users.findUnique({ where: { email: admin.email } });

  if (!user) {
    const saltRounds = Number(process.env.SALT_ROUNDS ?? 10);

    user = await prisma.users.create({
      data: {
        username: admin.username,
        email: admin.email,
        password: await bcrypt.hash(admin.password, saltRounds),
      },
    });

    console.log(`Usuário ${admin.email} criado com a senha do seed.`);
  } else {
    console.log(`Usuário ${admin.email} já existia: senha mantida.`);
  }

  const adminRole = await prisma.roles.findUniqueOrThrow({
    where: { name: 'ADMIN' },
  });

  await prisma.userRoles.upsert({
    where: { userId_roleId: { userId: user.id, roleId: adminRole.id } },
    update: {},
    create: { userId: user.id, roleId: adminRole.id },
  });

  console.log(`Usuário ${admin.email} promovido a ADMIN.`);
}

async function main() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  });
  const prisma = new PrismaClient({ adapter });

  try {
    await seedRoles(prisma);
    await seedFirstAdmin(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
