import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LocalStrategy } from '../../src/auth/strategies/local.strategy';
import { Role } from '../../src/roles/entities/role.entity';
import { RoleRepository } from '../../src/roles/repositories/roles.repository';
import { User } from '../../src/users/entities/user.entity';
import { UserRepository } from '../../src/users/repositories/users.repository';

jest.mock('bcrypt');

describe('LocalStrategy', () => {
  let strategy: LocalStrategy;
  let userRepository: jest.Mocked<UserRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;
  const compare = bcrypt.compare as jest.Mock;

  const user = new User({
    id: 'user-id',
    username: 'usuario',
    email: 'usuario@email.com',
    password: 'hash-da-senha',
  });

  const sellerRole = new Role({
    id: 'role-id',
    name: 'SELLER',
    description: 'Vendedor',
  });

  beforeEach(() => {
    userRepository = {
      getOneUserById: jest.fn(),
      getOneUserByEmail: jest.fn(),
      getManyUsersPaginated: jest.fn(),
      createUser: jest.fn(),
      updateUser: jest.fn(),
      deleteUser: jest.fn(),
    };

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

    strategy = new LocalStrategy(userRepository, roleRepository);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('validate', () => {
    it('lança UnauthorizedException quando o email não existe', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);

      await expect(
        strategy.validate('inexistente@email.com', 'senha'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('lança UnauthorizedException quando a senha está incorreta', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(user);
      compare.mockResolvedValue(false);

      await expect(
        strategy.validate('usuario@email.com', 'senha-errada'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('lança UnauthorizedException quando o usuário está inativo', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(
        new User({ ...user, deletedAt: new Date('2026-09-01') }),
      );
      compare.mockResolvedValue(true);

      await expect(
        strategy.validate('usuario@email.com', 'senha'),
      ).rejects.toThrow(new UnauthorizedException('Credenciais inválidas'));
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(roleRepository.getManyRolesByUserId).not.toHaveBeenCalled();
    });

    it('devolve o usuário autenticado com os nomes das roles', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(user);
      compare.mockResolvedValue(true);
      roleRepository.getManyRolesByUserId.mockResolvedValue([sellerRole]);

      await expect(
        strategy.validate('usuario@email.com', 'senha'),
      ).resolves.toEqual({
        id: 'user-id',
        email: 'usuario@email.com',
        roles: ['SELLER'],
      });
    });
  });
});
