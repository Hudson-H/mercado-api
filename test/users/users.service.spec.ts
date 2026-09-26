import { ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { User } from '../../src/users/entities/user.entity';
import { UserRepository } from '../../src/users/repositories/users.repository';
import { USERS_REPOSITORY } from '../../src/users/repositories/users.repository.token';
import { UsersService } from '../../src/users/users.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hash-da-senha'),
}));

const hash = bcrypt.hash as jest.MockedFunction<typeof bcrypt.hash>;

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: jest.Mocked<UserRepository>;
  let configService: jest.Mocked<Pick<ConfigService, 'get'>>;

  const existingUser = new User({
    id: 'user-id',
    username: 'usuario',
    email: 'usuario@email.com',
    password: 'hash-da-senha',
  });

  const newUser = () =>
    new User({
      username: 'novo-usuario',
      email: 'novo@email.com',
      password: 'senha-em-texto',
    });

  beforeEach(async () => {
    userRepository = {
      getOneUserById: jest.fn(),
      getOneUserByEmail: jest.fn(),
      getManyUsersPaginated: jest.fn(),
      createUser: jest.fn(),
    };

    configService = { get: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: USERS_REPOSITORY, useValue: userRepository },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createUser', () => {
    it('não permite dois usuários com o mesmo email', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(existingUser);

      await expect(service.createUser(newUser())).rejects.toThrow(
        ConflictException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('nunca persiste a senha em texto puro', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      userRepository.createUser.mockImplementation((user) =>
        Promise.resolve(user),
      );

      const createdUser = await service.createUser(newUser());

      expect(createdUser.password).toBe('hash-da-senha');
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hash-da-senha' }),
      );
    });

    it('gera o hash com o número de salt rounds configurado', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      userRepository.createUser.mockResolvedValue(existingUser);
      configService.get.mockReturnValue('12');

      await service.createUser(newUser());

      expect(hash).toHaveBeenCalledWith('senha-em-texto', 12);
    });

    it('usa 10 salt rounds quando SALT_ROUNDS não está configurado', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      userRepository.createUser.mockResolvedValue(existingUser);
      configService.get.mockReturnValue(undefined);

      await service.createUser(newUser());

      expect(hash).toHaveBeenCalledWith('senha-em-texto', 10);
    });
  });

  describe('listUsers', () => {
    it('devolve apenas os itens da página e o cursor do último deles', async () => {
      userRepository.getManyUsersPaginated.mockResolvedValue([
        { id: 'user-1', username: 'usuario-1' },
        { id: 'user-2', username: 'usuario-2' },
        { id: 'user-3', username: 'usuario-3' },
      ]);

      const result = await service.listUsers(2);

      expect(result.data).toHaveLength(2);
      expect(result.nextCursor).toBe('user-2');
    });
  });
});
