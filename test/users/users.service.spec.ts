import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AuthenticatedUser } from '../../src/auth/types/auth.types';
import { Role } from '../../src/roles/entities/role.entity';
import { RoleRepository } from '../../src/roles/repositories/roles.repository';
import { ROLES_REPOSITORY } from '../../src/roles/repositories/roles.repository.token';
import { EmployeeInformation } from '../../src/users/entities/employee-information.entity';
import { User } from '../../src/users/entities/user.entity';
import { UserRepository } from '../../src/users/repositories/users.repository';
import { USERS_REPOSITORY } from '../../src/users/repositories/users.repository.token';
import { UsersService } from '../../src/users/users.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hash-da-senha'),
  compare: jest.fn(),
}));

const hash = bcrypt.hash as jest.MockedFunction<typeof bcrypt.hash>;
const compare = bcrypt.compare as jest.MockedFunction<
  (data: string, encrypted: string) => Promise<boolean>
>;

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: jest.Mocked<UserRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;
  let configService: jest.Mocked<Pick<ConfigService, 'get'>>;

  const adminRole = new Role({
    id: 'admin-role-id',
    name: 'ADMIN',
    description: 'Administrador do sistema',
  });

  const sellerRole = new Role({
    id: 'seller-role-id',
    name: 'SELLER',
    description: 'Vendedor',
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

  const employee = (terminationDate: Date | null = null) =>
    new EmployeeInformation({
      id: 'employee-id',
      name: 'Fulano de Tal',
      phone: '11999999999',
      birthDate: new Date('1990-05-10'),
      hireDate: new Date('2020-01-15'),
      terminationDate,
    });

  const existingUser = (terminationDate: Date | null = null) =>
    new User({
      id: 'user-id',
      username: 'usuario',
      email: 'usuario@email.com',
      password: 'hash-da-senha',
      employeeInformation: employee(terminationDate),
    });

  const newUser = () =>
    new User({
      username: 'novo-usuario',
      email: 'novo@email.com',
      password: 'senha-em-texto',
      employeeInformation: new EmployeeInformation({
        name: 'Ciclano',
        phone: '11988888888',
        birthDate: new Date('1995-03-20'),
        hireDate: new Date('2024-02-01'),
      }),
    });

  beforeEach(async () => {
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
      getManyRolesByUserId: jest.fn().mockResolvedValue([]),
      countActiveUsersByRoleName: jest.fn(),
      createRole: jest.fn(),
      createUserRole: jest.fn(),
      deleteUserRole: jest.fn(),
      deleteUserRoleKeepingActiveHolder: jest.fn(),
    };

    configService = { get: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: USERS_REPOSITORY, useValue: userRepository },
        { provide: ROLES_REPOSITORY, useValue: roleRepository },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);

    userRepository.createUser.mockImplementation((user) =>
      Promise.resolve(user),
    );
    userRepository.updateUser.mockImplementation((user) =>
      Promise.resolve(user),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createUser', () => {
    it('não permite dois usuários com o mesmo email', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(existingUser());

      await expect(service.createUser(newUser(), [], admin)).rejects.toThrow(
        ConflictException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('nunca persiste nem devolve a senha em texto puro', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);

      const profile = await service.createUser(newUser(), [], admin);

      expect(profile).not.toHaveProperty('password');
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hash-da-senha' }),
        [],
      );
    });

    it('repassa os dados de funcionário ao repositório', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);

      const profile = await service.createUser(newUser(), [], admin);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          employeeInformation: expect.objectContaining({
            name: 'Ciclano',
            phone: '11988888888',
          }) as EmployeeInformation,
        }),
        [],
      );
      expect(profile.employeeInformation?.name).toBe('Ciclano');
    });

    it('lança BadRequestException quando a data de nascimento não está no passado', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      const user = newUser();
      user.employeeInformation!.birthDate = new Date(Date.now() + 86400000);

      await expect(service.createUser(user, [], admin)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('lança BadRequestException quando a contratação é anterior ao nascimento', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      const user = newUser();
      user.employeeInformation!.hireDate = new Date('1980-01-01');

      await expect(service.createUser(user, [], admin)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('cria o usuário com os cargos informados', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      roleRepository.getOneRoleById.mockResolvedValue(sellerRole);

      const profile = await service.createUser(
        newUser(),
        ['seller-role-id'],
        manager,
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).toHaveBeenCalledWith(expect.any(User), [
        'seller-role-id',
      ]);
      expect(profile.roles).toEqual([
        { id: 'seller-role-id', name: 'SELLER', description: 'Vendedor' },
      ]);
    });

    it('lança NotFoundException para role inexistente', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      roleRepository.getOneRoleById.mockResolvedValue(null);

      await expect(
        service.createUser(newUser(), ['role-inexistente'], admin),
      ).rejects.toThrow(NotFoundException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('lança ForbiddenException quando MANAGER/HR_MANAGER informa ADMIN', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      roleRepository.getOneRoleById.mockResolvedValue(adminRole);

      await expect(
        service.createUser(newUser(), ['admin-role-id'], manager),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('gera o hash com o número de salt rounds configurado', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      configService.get.mockReturnValue('12');

      await service.createUser(newUser(), [], admin);

      expect(hash).toHaveBeenCalledWith('senha-em-texto', 12);
    });

    it('usa 10 salt rounds quando SALT_ROUNDS não está configurado', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      configService.get.mockReturnValue(undefined);

      await service.createUser(newUser(), [], admin);

      expect(hash).toHaveBeenCalledWith('senha-em-texto', 10);
    });
  });

  describe('listUsers', () => {
    it('devolve apenas os itens da página e o cursor do último deles', async () => {
      userRepository.getManyUsersPaginated.mockResolvedValue([
        {
          id: 'user-1',
          username: 'usuario-1',
          deletedAt: null,
          employeeInformation: null,
        },
        {
          id: 'user-2',
          username: 'usuario-2',
          deletedAt: null,
          employeeInformation: null,
        },
        {
          id: 'user-3',
          username: 'usuario-3',
          deletedAt: null,
          employeeInformation: null,
        },
      ]);

      const result = await service.listUsers(2);

      expect(result.data).toHaveLength(2);
      expect(result.nextCursor).toBe('user-2');
    });

    it('repassa includeInactive ao repositório, com false por padrão', async () => {
      userRepository.getManyUsersPaginated.mockResolvedValue([]);

      await service.listUsers(10);
      await service.listUsers(10, true, 'cursor-id');

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.getManyUsersPaginated).toHaveBeenNthCalledWith(
        1,
        10,
        false,
        undefined,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.getManyUsersPaginated).toHaveBeenNthCalledWith(
        2,
        10,
        true,
        'cursor-id',
      );
    });
  });

  describe('getUser', () => {
    it('devolve o perfil com os cargos e sem a senha', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      roleRepository.getManyRolesByUserId.mockResolvedValue([sellerRole]);

      const profile = await service.getUser('user-id');

      expect(profile).not.toHaveProperty('password');
      expect(profile.email).toBe('usuario@email.com');
      expect(profile.employeeInformation?.name).toBe('Fulano de Tal');
      expect(profile.roles.map((role) => role.name)).toEqual(['SELLER']);
    });

    it('lança NotFoundException quando o usuário não existe', async () => {
      userRepository.getOneUserById.mockResolvedValue(null);

      await expect(service.getUser('user-inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateUser', () => {
    it('atualiza dados cadastrais e de funcionário', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      userRepository.getOneUserByEmail.mockResolvedValue(null);

      const profile = await service.updateUser(
        'user-id',
        { email: 'novo-email@email.com', name: 'Fulano Silva' },
        manager,
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'user-id',
          email: 'novo-email@email.com',
          password: 'hash-da-senha',
          employeeInformation: expect.objectContaining({
            name: 'Fulano Silva',
            phone: '11999999999',
          }) as EmployeeInformation,
        }),
      );
      expect(profile).not.toHaveProperty('password');
    });

    it('lança NotFoundException quando o usuário não existe', async () => {
      userRepository.getOneUserById.mockResolvedValue(null);

      await expect(
        service.updateUser('user-inexistente', { name: 'Nome' }, admin),
      ).rejects.toThrow(NotFoundException);
    });

    it('lança ForbiddenException no próprio id', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());

      await expect(
        service.updateUser(
          'user-id',
          { name: 'Nome' },
          {
            ...manager,
            id: 'user-id',
          },
        ),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).not.toHaveBeenCalled();
    });

    it('lança ForbiddenException quando MANAGER altera um ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);

      await expect(
        service.updateUser('user-id', { name: 'Nome' }, manager),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).not.toHaveBeenCalled();
    });

    it('permite que um ADMIN altere outro ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);

      await service.updateUser('user-id', { name: 'Nome' }, admin);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).toHaveBeenCalled();
    });

    it('lança ConflictException para email em uso', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      userRepository.getOneUserByEmail.mockResolvedValue(
        new User({
          id: 'outro-id',
          username: 'outro',
          email: 'em-uso@email.com',
          password: 'hash',
        }),
      );

      await expect(
        service.updateUser('user-id', { email: 'em-uso@email.com' }, admin),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).not.toHaveBeenCalled();
    });

    it('lança BadRequestException ao criar dados de funcionário incompletos', async () => {
      userRepository.getOneUserById.mockResolvedValue(
        new User({
          id: 'user-id',
          username: 'usuario',
          email: 'usuario@email.com',
          password: 'hash-da-senha',
        }),
      );

      await expect(
        service.updateUser('user-id', { phone: '11977777777' }, admin),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteUser', () => {
    it('preenche deletedAt e terminationDate quando ausente', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());

      await service.deleteUser('user-id', manager);

      const [id, deletedAt, terminationDate] =
        userRepository.deleteUser.mock.calls[0];
      expect(id).toBe('user-id');
      expect(deletedAt).toBeInstanceOf(Date);
      expect(terminationDate).toBe(deletedAt);
    });

    it('mantém a terminationDate já informada', async () => {
      const terminationDate = new Date('2026-08-31');
      userRepository.getOneUserById.mockResolvedValue(
        existingUser(terminationDate),
      );

      await service.deleteUser('user-id', manager);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.deleteUser).toHaveBeenCalledWith(
        'user-id',
        expect.any(Date),
        terminationDate,
      );
    });

    it('lança ForbiddenException no próprio id', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());

      await expect(
        service.deleteUser('user-id', { ...admin, id: 'user-id' }),
      ).rejects.toThrow(ForbiddenException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.deleteUser).not.toHaveBeenCalled();
    });

    it('lança ForbiddenException quando não-ADMIN exclui ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);

      await expect(service.deleteUser('user-id', manager)).rejects.toThrow(
        ForbiddenException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.deleteUser).not.toHaveBeenCalled();
    });

    it('lança ConflictException ao excluir o último ADMIN', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      roleRepository.getManyRolesByUserId.mockResolvedValue([adminRole]);
      roleRepository.countActiveUsersByRoleName.mockResolvedValue(1);

      await expect(service.deleteUser('user-id', admin)).rejects.toThrow(
        ConflictException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.deleteUser).not.toHaveBeenCalled();
    });

    it('lança ConflictException quando o usuário já foi excluído', async () => {
      const user = existingUser();
      user.deletedAt = new Date();
      userRepository.getOneUserById.mockResolvedValue(user);

      await expect(service.deleteUser('user-id', manager)).rejects.toThrow(
        ConflictException,
      );
    });

    it('lança NotFoundException quando o usuário não existe', async () => {
      userRepository.getOneUserById.mockResolvedValue(null);

      await expect(
        service.deleteUser('user-inexistente', manager),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateMe', () => {
    it('altera username e phone do próprio usuário', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());

      const profile = await service.updateMe('user-id', {
        username: 'novo-nome',
        phone: '11966666666',
      });

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'novo-nome',
          email: 'usuario@email.com',
          employeeInformation: expect.objectContaining({
            phone: '11966666666',
            name: 'Fulano de Tal',
          }) as EmployeeInformation,
        }),
      );
      expect(profile).not.toHaveProperty('password');
    });
  });

  describe('changePassword', () => {
    it('troca a senha quando a atual confere, gravando o hash', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      compare.mockResolvedValue(true);
      hash.mockResolvedValueOnce('hash-da-nova-senha' as never);

      await service.changePassword('user-id', 'SenhaAtual1!', 'NovaSenha1!');

      expect(compare).toHaveBeenCalledWith('SenhaAtual1!', 'hash-da-senha');
      expect(hash).toHaveBeenCalledWith('NovaSenha1!', 10);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hash-da-nova-senha' }),
      );
    });

    it('lança BadRequestException quando a senha atual está errada', async () => {
      userRepository.getOneUserById.mockResolvedValue(existingUser());
      compare.mockResolvedValue(false);

      await expect(
        service.changePassword('user-id', 'errada', 'NovaSenha1!'),
      ).rejects.toThrow(BadRequestException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.updateUser).not.toHaveBeenCalled();
    });
  });
});
