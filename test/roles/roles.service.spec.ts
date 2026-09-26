import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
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
      createRole: jest.fn(),
      createUserRole: jest.fn(),
      deleteUserRole: jest.fn(),
    };

    userRepository = {
      getOneUserById: jest.fn(),
      getOneUserByEmail: jest.fn(),
      getManyUsersPaginated: jest.fn(),
      createUser: jest.fn(),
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
        service.assignRoleToUser('user-id', 'role-id'),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.createUserRole).not.toHaveBeenCalled();
    });
  });

  describe('removeRoleFromUser', () => {
    it('lança NotFoundException quando o usuário não possui a role', async () => {
      roleRepository.getManyRolesByUserId.mockResolvedValue([]);

      await expect(
        service.removeRoleFromUser('user-id', 'role-id'),
      ).rejects.toThrow(NotFoundException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.deleteUserRole).not.toHaveBeenCalled();
    });
  });
});
