import { Injectable } from '@nestjs/common';
import { UserRepository } from './users.repository';
import { PrismaService } from '../../prisma/prisma.service';
import { User } from '../entities/user.entity';
import { UserReturn } from '../types/user.types';

@Injectable()
export class PrismaUsersRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOneUserById(id: string): Promise<User | null> {
    return this.prisma.users.findUnique({
      where: { id },
    });
  }

  async getOneUserByEmail(email: string): Promise<User | null> {
    return this.prisma.users.findUnique({
      where: { email },
    });
  }

  async getManyUsersPaginated(
    take: number,
    cursor?: string,
  ): Promise<UserReturn[] | []> {
    return await this.prisma.users.findMany({
      take: take + 1,
      skip: cursor ? 1 : undefined,
      cursor: cursor ? { id: cursor } : undefined,
      omit: {
        email: true,
        password: true,
      },
    });
  }

  async createUser(user: User): Promise<User> {
    return await this.prisma.users.create({
      data: {
        username: user.username,
        email: user.email,
        password: user.password,
      },
    });
  }
}
