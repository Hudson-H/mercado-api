import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import type { UserRepository } from './repositories/usersRepository';
import { USERS_REPOSITORY } from './repositories/usersRepository.token';
import { UserReturn } from './types/user.types';

type PaginatedResult<T> = {
  data: T[];
  nextCursor: string | null;
};

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private userRepository: UserRepository,
    private configService: ConfigService,
  ) {}

  async createUser(user: User): Promise<User> {
    const userAlreadyExist = await this.userRepository.getOneUserByEmail(
      user.email,
    );

    if (userAlreadyExist) {
      throw new ConflictException('Utilize outro email!');
    }

    const saltRounds = Number(this.configService.get('SALT_ROUNDS') ?? 10);
    user.password = await bcrypt.hash(user.password, saltRounds);

    return this.userRepository.createUser(user);
  }

  async users(
    take: number = 10,
    cursor?: string,
  ): Promise<PaginatedResult<UserReturn>> {
    const users = await this.userRepository.getManyUsersPaginated(take, cursor);

    const hasNextPage = users.length > take;

    const data = hasNextPage ? users.slice(0, take) : users;

    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].id! : null;

    return {
      data,
      nextCursor,
    };
  }

  //update(id: number, updateUserDto: UpdateUserDto) {
  //  return `This action updates a #${id} user`;
  //}

  //remove(id: number) {
  //  return `This action removes a #${id} user`;
  //}
}
