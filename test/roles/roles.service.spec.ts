import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthenticatedUser } from '../../src/auth/types/auth.types';
import { LastActiveRoleHolderError } from '../../src/roles/entities/last-active-role-holder.error';
import { Role } from '../../src/roles/entities/role.entity';
import { RoleRepository } from '../../src/roles/repositories/roles.repository';
import { ROLES_REPOSITORY } from '../../src/roles/repositories/roles.repository.token';
import { RolesService } from '../../src/roles/roles.service';
import { User } from '../../src/users/entities/user.entity';
import { UserRepository } from '../../src/users/repositories/users.repository';
import { USERS_REPOSITORY } from '../../src/users/repositories/users.repository.token';

describe('RolesService', () => {
  let service: RolesService;
  let roleRepository: jest.Mocked<RoleRepository>;
  let userRepository: jest.Mocked<UserRepository>;

  const adminRole = new Role({
    id: 'role-id',
    name: 'ADMIN',
    description: 'Administrador do sistema',
  });

  const managerRole = new Role({
    id: 'manager-role-id',
    name: 'MANAGER',
    description: 'Gerente',
  });

  const stockCheckerRole = new Role({
    id: 'stock-checker-role-id',
    name: 'STOCK_CHECKER',
    description: 'Conferente',
  });

  const admin: AuthenticatedUser = {
    id: 'admin-id',
    email: 'admin@email.com',
    roles: ['ADMIN'],
  };

  const manager: AuthenticatedUser = {
    id: 'manager-id',
    email: 'gerente@email.com',
    roles: ['MANAGER'],
  };

  const hrManager: AuthenticatedUser = {
    id: 'hr-manager-id',
    email: 'rh@email.com',
    roles: ['HR_MANAGER'],
  };

  const user = new User({
    id: 'user-id',
    username: 'usuario',
    email: 'usuario@email.com',
    password: 'hash-da-senha',
  });

  beforeEach(async () => {
    roleRepository = {
      getOneRoleById: jest.fn(),
      getOneRoleByName: jest.fn(),
      getManyRolesPaginated: jest.fn(),
      getManyRolesByUserId: jest.fn(),
      countActiveUsersByRoleName: jest.fn(),
      createRole: jest.fn(),
      createUserRole: jest.fn(),
      deleteUserRole: jest.fn(),
      deleteUserRoleKeepingActiveHolder: jest.fn(),
    };

    userRepository = {
      getOneUserById: jest.fn(),
      getOneUserByEmail: jest.fn(),
      getManyUsersPaginated: jest.fn(),
      createUser: jest.fn(),
      updateUser: jest.fn(),
      deleteUser: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        { provide: ROLES_REPOSITORY, useValue: roleRepository },
        { provide: USERS_REPOSITORY, useValue: userRepository },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('createRole', () => {
    it('não permite duas roles com o mesmo nome', async () => {
      roleRepository.getOneRoleByName.mockResolvedValue(adminRole);

      await expect(
        service.createRole(
          new Role({ name: 'ADMIN', description: 'Administrador do sistema' }),
        ),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.createRole).not.toHaveBeenCalled();
    });
  });

  describe('listRoles', () => {
    it('devolve apenas os itens da página e o cursor do último deles', async () => {
      roleRepository.getManyRolesPaginated.mockResolvedValue([
        { id: 'role-1', name: 'ADMIN', description: 'Administrador' },
        { id: 'role-2', name: 'MANAGER', description: 'Gerente' },
        { id: 'role-3', name: 'HR_MANAGER', description: 'Gestor de RH' },
      ]);

      const result = await service.listRoles(2);

      expect(result.data).toHaveLength(2);
      expect(result.nextCursor).toBe('role-2');
    });
  });

  describe('listUserRoles', () => {
    it('lança NotFoundException quando o usuário não existe', async () => {
      userRepository.getOneUserById.mockResolvedValue(null);

      await expect(service.listUserRoles('user-inexistente')).rejects.toThrow(
        NotFoundException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.getManyRolesByUserId).not.toHaveBeenCalled();
    });
  });

  describe('assignRoleToUser', () => {
    it('lança ConflictException quando o usuário já possui a role', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(adminRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);

      await expect(
        service.assignRoleToUser('user-id', 'role-id', admin),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.createUserRole).not.toHaveBeenCalled();
    });

    it('permite que o ADMIN atribua o cargo ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(adminRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([]);

      await service.assignRoleToUser('user-id', 'role-id', admin);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.createUserRole).toHaveBeenCalledWith(
        'user-id',
        'role-id',
      );
    });

    it('permite que o MANAGER atribua STOCK_CHECKER a um usuário comum', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(stockCheckerRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([]);

      await service.assignRoleToUser(
        'user-id',
        'stock-checker-role-id',
        manager,
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.createUserRole).toHaveBeenCalledWith(
        'user-id',
        'stock-checker-role-id',
      );
    });

    it.each([
      ['MANAGER', manager],
      ['HR_MANAGER', hrManager],
    ])(
      'lança ForbiddenException quando o %s atribui o cargo ADMIN',
      async (_roleName, requester) => {
        userRepository.getOneUserById.mockResolvedValue(user);
        roleRepository.getOneRoleById.mockResolvedValue(adminRole);
        roleRepository.getManyRolesByUserId.mockResolvedValue([]);

        await expect(
          service.assignRoleToUser('user-id', 'role-id', requester),
        ).rejects.toThrow(ForbiddenException);
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(roleRepository.createUserRole).not.toHaveBeenCalled();
      },
    );

    it('lança ForbiddenException quando o MANAGER altera os cargos de um ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(stockCheckerRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);

      await expect(
        service.assignRoleToUser('user-id', 'stock-checker-role-id', manager),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.createUserRole).not.toHaveBeenCalled();
    });

    it('lança ForbiddenException quando o HR_MANAGER altera os próprios cargos', async () => {
      userRepository.getOneUserById.mockResolvedValue(
        new User({ ...user, id: 'hr-manager-id' }),
      );
      roleRepository.getOneRoleById.mockResolvedValue(stockCheckerRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([]);

      await expect(
        service.assignRoleToUser(
          'hr-manager-id',
          'stock-checker-role-id',
          hrManager,
        ),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.createUserRole).not.toHaveBeenCalled();
    });

    it('lança NotFoundException antes de ForbiddenException quando a role não existe', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(null);

      await expect(
        service.assignRoleToUser('user-id', 'role-id', manager),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeRoleFromUser', () => {
    it('lança NotFoundException quando o usuário não existe', async () => {
      userRepository.getOneUserById.mockResolvedValue(null);

      await expect(
        service.removeRoleFromUser('user-id', 'role-id', admin),
      ).rejects.toThrow(NotFoundException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });

    it('lança NotFoundException quando o usuário não possui a role', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(stockCheckerRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([]);

      await expect(
        service.removeRoleFromUser('user-id', 'stock-checker-role-id', admin),
      ).rejects.toThrow(NotFoundException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });

    it('permite que o HR_MANAGER remova STOCK_CHECKER de um usuário comum', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(stockCheckerRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([stockCheckerRole]);

      await service.removeRoleFromUser(
        'user-id',
        'stock-checker-role-id',
        hrManager,
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).toHaveBeenCalledWith(
        'user-id',
        'stock-checker-role-id',
      );
    });

    it('lança ForbiddenException quando o MANAGER remove o cargo ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(adminRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);

      await expect(
        service.removeRoleFromUser('user-id', 'role-id', manager),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });

    it('lança ForbiddenException quando o MANAGER remove um cargo de um ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(managerRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([
        adminRole,
        managerRole,
      ]);

      await expect(
        service.removeRoleFromUser('user-id', 'manager-role-id', manager),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });

    it('lança ForbiddenException quando o MANAGER remove os próprios cargos', async () => {
      userRepository.getOneUserById.mockResolvedValue(
        new User({ ...user, id: 'manager-id' }),
      );
      roleRepository.getOneRoleById.mockResolvedValue(managerRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([managerRole]);

      await expect(
        service.removeRoleFromUser('manager-id', 'manager-role-id', manager),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });

    it('lança ConflictException ao remover o cargo ADMIN do último administrador ativo', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(adminRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);
      roleRepository.countActiveUsersByRoleName.mockResolvedValue(1);

      await expect(
        service.removeRoleFromUser('user-id', 'role-id', admin),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });

    it('remove o cargo ADMIN normalmente quando há outro administrador ativo', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(adminRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);
      roleRepository.countActiveUsersByRoleName.mockResolvedValue(2);

      await service.removeRoleFromUser('user-id', 'role-id', admin);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.countActiveUsersByRoleName).toHaveBeenCalledWith(
        'ADMIN',
      );
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        roleRepository.deleteUserRoleKeepingActiveHolder,
      ).toHaveBeenCalledWith('user-id', 'role-id');
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });

    it('lança ConflictException quando outro administrador é removido ao mesmo tempo', async () => {
      userRepository.getOneUserById.mockResolvedValue(user);
      roleRepository.getOneRoleById.mockResolvedValue(adminRole);
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);
      roleRepository.countActiveUsersByRoleName.mockResolvedValue(2);
      roleRepository.deleteUserRoleKeepingActiveHolder.mockRejectedValue(
        new LastActiveRoleHolderError('role-id'),
      );

      await expect(
        service.removeRoleFromUser('user-id', 'role-id', admin),
      ).rejects.toThrow(ConflictException);
    });
  });
});
