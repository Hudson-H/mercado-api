import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LocalStrategy } from '../../../src/auth/strategies/local.strategy';
import type { UserRepository } from '../../../src/users/repositories/usersRepository';
import { User } from '../../../src/users/entities/user.entity';

describe('LocalStrategy', () => {
  let strategy: LocalStrategy;
  let userRepository: jest.Mocked<Pick<UserRepository, 'getOneUserByEmail'>>;

  beforeEach(() => {
    userRepository = {
      getOneUserByEmail: jest.fn(),
    };

    strategy = new LocalStrategy(userRepository as unknown as UserRepository);
  });

  it('throws UnauthorizedException when the user does not exist', async () => {
    userRepository.getOneUserByEmail.mockResolvedValue(null);

    await expect(
      strategy.validate('test@test.com', 'any-password'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException when the password does not match', async () => {
    const hashed = await bcrypt.hash('correct-password', 4);
    userRepository.getOneUserByEmail.mockResolvedValue(
      new User({
        id: 'user-1',
        username: 'user',
        email: 'user@test.com',
        password: hashed,
      }),
    );

    await expect(
      strategy.validate('user@test.com', 'wrong-password'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('returns the authenticated user without the password when credentials match', async () => {
    const hashed = await bcrypt.hash('correct-password', 4);
    userRepository.getOneUserByEmail.mockResolvedValue(
      new User({
        id: 'user-1',
        username: 'user',
        email: 'user@test.com',
        password: hashed,
      }),
    );

    const result = await strategy.validate('user@test.com', 'correct-password');

    expect(result).toEqual({
      id: 'user-1',
      email: 'user@test.com',
    });
  });
});
