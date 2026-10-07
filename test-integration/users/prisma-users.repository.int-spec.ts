import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../src/prisma/prisma.service';
import { EmployeeInformation } from '../../src/users/entities/employee-information.entity';
import { User } from '../../src/users/entities/user.entity';
import { PrismaUsersRepository } from '../../src/users/repositories/prisma-users.repository';
import {
  createTestDatabase,
  TestDatabase,
  truncateAllTables,
} from '../support/database';
import { createRole, createUser } from '../support/factories';

describe('PrismaUsersRepository (integração)', () => {
  let database: TestDatabase<PrismaUsersRepository>;
  let prisma: PrismaService;
  let repository: PrismaUsersRepository;

  beforeAll(async () => {
    database = await createTestDatabase(PrismaUsersRepository);
    prisma = database.prisma;
    repository = database.subject;
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await database.moduleRef.close();
  });

  it('não grava usuário nem funcionário quando um dos cargos informados não existe', async () => {
    const seller = await createRole(prisma, 'SELLER');

    const user = new User({
      username: 'maria',
      email: 'maria@email.com',
      password: 'hash-da-senha',
      employeeInformation: new EmployeeInformation({
        name: 'Maria Souza',
        phone: '11999999999',
        birthDate: new Date('1990-05-10'),
        hireDate: new Date('2026-01-02'),
      }),
    });

    await expect(
      repository.createUser(user, [seller.id, randomUUID()]),
    ).rejects.toMatchObject({ code: 'P2003' });

    expect(await prisma.users.count()).toBe(0);
    expect(await prisma.employeeInformation.count()).toBe(0);
    expect(await prisma.userRoles.count()).toBe(0);
  });

  it('cria os dados de funcionário e exclui logicamente usuários que não tinham funcionário', async () => {
    const admin = await createUser(prisma, { username: 'admin' });
    const otherAdmin = await createUser(prisma, { username: 'outro-admin' });

    const storedAdmin = await repository.getOneUserById(admin.id);
    expect(storedAdmin?.employeeInformation).toBeNull();

    storedAdmin!.employeeInformation = new EmployeeInformation({
      name: 'Administrador',
      phone: '11988887777',
      birthDate: new Date('1985-03-20'),
      hireDate: new Date('2026-01-02'),
    });

    const updatedAdmin = await repository.updateUser(storedAdmin!);

    expect(updatedAdmin.employeeInformation).toMatchObject({
      name: 'Administrador',
      phone: '11988887777',
      birthDate: new Date('1985-03-20'),
      hireDate: new Date('2026-01-02'),
      terminationDate: null,
    });
    expect(
      await prisma.employeeInformation.count({ where: { userId: admin.id } }),
    ).toBe(1);

    const deletedAt = new Date('2026-10-03T12:00:00Z');

    await repository.deleteUser(otherAdmin.id, deletedAt, null);

    const deletedAdmin = await repository.getOneUserById(otherAdmin.id);
    expect(deletedAdmin?.deletedAt).toEqual(deletedAt);
    expect(deletedAdmin?.employeeInformation).toBeNull();
  });
});
