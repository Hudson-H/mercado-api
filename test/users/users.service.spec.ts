import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../../src/users/users.service';
import { USERS_REPOSITORY } from '../../src/users/repositories/usersRepository.token';
import type { UserRepository } from '../../src/users/repositories/usersRepository';
import { User } from '../../src/users/entities/user.entity';
import { UserReturn } from '../../src/users/types/user.types';

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: jest.Mocked<UserRepository>;
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    userRepository = {
      getOneUserById: jest.fn(),
      getOneUserByEmail: jest.fn(),
      getManyUsersPaginated: jest.fn(),
      createUser: jest.fn(),
    };

    configService = {
      get: jest.fn(),
    };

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
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createUser', () => {
    it('throws ConflictException when a user with the same email already exists', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(
        new User({
          id: 'user-1',
          username: 'existing',
          email: 'user@test.com',
          password: 'hashed',
        }),
      );

      await expect(
        service.createUser(
          new User({
            username: 'new',
            email: 'user@test.com',
            password: 'Plain123!',
          }),
        ),
      ).rejects.toThrow(ConflictException);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    it('hashes the password using the configured salt rounds before creating the user', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      userRepository.createUser.mockImplementation((user) =>
        Promise.resolve(user),
      );
      configService.get.mockReturnValue('12');
      const hashSpy = jest
        .spyOn(bcrypt, 'hash')
        .mockResolvedValue('hashed-password' as never);

      const user = new User({
        username: 'new',
        email: 'new@test.com',
        password: 'Plain123!',
      });

      const result = await service.createUser(user);

      expect(configService.get).toHaveBeenCalledWith('SALT_ROUNDS');
      expect(hashSpy).toHaveBeenCalledWith('Plain123!', 12);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hashed-password' }),
      );
      expect(result.password).toBe('hashed-password');
    });

    it('defaults to 10 salt rounds when SALT_ROUNDS is not configured', async () => {
      userRepository.getOneUserByEmail.mockResolvedValue(null);
      userRepository.createUser.mockImplementation((user) =>
        Promise.resolve(user),
      );
      configService.get.mockReturnValue(undefined);
      const hashSpy = jest
        .spyOn(bcrypt, 'hash')
        .mockResolvedValue('hashed-password' as never);

      await service.createUser(
        new User({
          username: 'new',
          email: 'new@test.com',
          password: 'Plain123!',
        }),
      );

      expect(hashSpy).toHaveBeenCalledWith('Plain123!', 10);
    });
  });

  describe('users', () => {
    it('returns all results with no nextCursor when there is no next page', async () => {
      const found: UserReturn[] = [
        { id: '1', username: 'a' },
        { id: '2', username: 'b' },
      ];
      userRepository.getManyUsersPaginated.mockResolvedValue(found);

      const result = await service.users(10, undefined);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.getManyUsersPaginated).toHaveBeenCalledWith(
        10,
        undefined,
      );
      expect(result).toEqual({ data: found, nextCursor: null });
    });

    it('slices off the extra record and returns its predecessor id as nextCursor when there is a next page', async () => {
      const found: UserReturn[] = [
        { id: '1', username: 'a' },
        { id: '2', username: 'b' },
        { id: '3', username: 'c' },
      ];
      userRepository.getManyUsersPaginated.mockResolvedValue(found);

      const result = await service.users(2, 'cursor-0');

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.getManyUsersPaginated).toHaveBeenCalledWith(
        2,
        'cursor-0',
      );
      expect(result).toEqual({
        data: [found[0], found[1]],
        nextCursor: '2',
      });
    });

    it('defaults take to 10 when not provided', async () => {
      userRepository.getManyUsersPaginated.mockResolvedValue([]);

      await service.users();

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userRepository.getManyUsersPaginated).toHaveBeenCalledWith(
        10,
        undefined,
      );
    });
  });
});
