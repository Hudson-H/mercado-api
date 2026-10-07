import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service';
import { PrismaRolesRepository } from '../../src/roles/repositories/prisma-roles.repository';
import { ROLES_REPOSITORY } from '../../src/roles/repositories/roles.repository.token';
import { RolesService } from '../../src/roles/roles.service';
import { PrismaUsersRepository } from '../../src/users/repositories/prisma-users.repository';
import { USERS_REPOSITORY } from '../../src/users/repositories/users.repository.token';
import {
  createTestDatabase,
  TestDatabase,
  truncateAllTables,
} from '../support/database';
import { createRole, createUser } from '../support/factories';

function createBarrier(parties: number): () => Promise<void> {
  let arrived = 0;
  let release!: () => void;
  const allArrived = new Promise<void>((resolve) => (release = resolve));

  return async () => {
    arrived += 1;

    if (arrived === parties) {
      release();
    }

    await allArrived;
  };
}

describe('PrismaRolesRepository (integração)', () => {
  let database: TestDatabase<PrismaRolesRepository>;
  let prisma: PrismaService;
  let repository: PrismaRolesRepository;
  let service: RolesService;

  beforeAll(async () => {
    database = await createTestDatabase(PrismaRolesRepository, {
      providers: [
        RolesService,
        { provide: ROLES_REPOSITORY, useExisting: PrismaRolesRepository },
        { provide: USERS_REPOSITORY, useClass: PrismaUsersRepository },
      ],
    });
    prisma = database.prisma;
    repository = database.subject;
    service = database.moduleRef.get(RolesService);
  });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await database.moduleRef.close();
  });

  it('conta só usuários ativos com o cargo, sem duplicar quem tem mais de um cargo', async () => {
    const admin = await createRole(prisma, 'ADMIN');
    const seller = await createRole(prisma, 'SELLER');

    await createUser(prisma, { roleIds: [admin.id, seller.id] });
    await createUser(prisma, { roleIds: [admin.id] });
    await createUser(prisma, {
      roleIds: [admin.id],
      deletedAt: new Date('2026-10-01T10:00:00Z'),
    });
    await createUser(prisma, { roleIds: [seller.id] });
    await createUser(prisma);

    expect(await repository.countActiveUsersByRoleName('ADMIN')).toBe(2);
    expect(await repository.countActiveUsersByRoleName('SELLER')).toBe(2);
    expect(await repository.countActiveUsersByRoleName('MANAGER')).toBe(0);
  });

  it('mantém ao menos um ADMIN quando dois administradores removem o cargo um do outro ao mesmo tempo (corrida conhecida, RN-ACE-07)', async () => {
    const adminRole = await createRole(prisma, 'ADMIN');
    const first = await createUser(prisma, { roleIds: [adminRole.id] });
    const second = await createUser(prisma, { roleIds: [adminRole.id] });

    const bothCounted = createBarrier(2);
    const realRepository = new PrismaRolesRepository(prisma);

    jest
      .spyOn(repository, 'countActiveUsersByRoleName')
      .mockImplementation(async (name: string) => {
        const count = await realRepository.countActiveUsersByRoleName(name);
        await bothCounted();
        return count;
      });

    const results = await Promise.allSettled([
      service.removeRoleFromUser(second.id, adminRole.id, {
        id: first.id,
        email: first.email,
        roles: ['ADMIN'],
      }),
      service.removeRoleFromUser(first.id, adminRole.id, {
        id: second.id,
        email: second.email,
        roles: ['ADMIN'],
      }),
    ]);

    expect(await repository.countActiveUsersByRoleName('ADMIN')).toBe(1);
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );

    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictException);
  });
});
