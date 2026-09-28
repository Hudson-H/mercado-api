import { Injectable } from '@nestjs/common';
import {
  EmployeeInformation as PrismaEmployeeInformation,
  Users as PrismaUser,
} from '../../../prisma/generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { EmployeeInformation } from '../entities/employee-information.entity';
import { User } from '../entities/user.entity';
import { UserReturn } from '../types/user.types';
import { UserRepository } from './users.repository';

type PrismaUserWithEmployee = PrismaUser & {
  employeeInformation: PrismaEmployeeInformation | null;
};

@Injectable()
export class PrismaUsersRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOneUserById(id: string): Promise<User | null> {
    const user = await this.prisma.users.findUnique({
      where: { id },
      include: { employeeInformation: true },
    });

    return user ? this.toEntity(user) : null;
  }

  async getOneUserByEmail(email: string): Promise<User | null> {
    const user = await this.prisma.users.findUnique({
      where: { email },
      include: { employeeInformation: true },
    });

    return user ? this.toEntity(user) : null;
  }

  async getManyUsersPaginated(
    take: number,
    includeInactive: boolean,
    cursor?: string,
  ): Promise<UserReturn[] | []> {
    const users = await this.prisma.users.findMany({
      take: take + 1,
      skip: cursor ? 1 : undefined,
      cursor: cursor ? { id: cursor } : undefined,
      where: includeInactive ? {} : { deletedAt: null },
      include: { employeeInformation: true },
    });

    return users.map((user) => ({
      id: user.id,
      username: user.username,
      deletedAt: user.deletedAt,
      employeeInformation: user.employeeInformation
        ? this.toEmployeeEntity(user.employeeInformation)
        : null,
    }));
  }

  async createUser(user: User, roleIds: string[]): Promise<User> {
    const employee = user.employeeInformation!;

    const createdUser = await this.prisma.users.create({
      data: {
        username: user.username,
        email: user.email,
        password: user.password,
        employeeInformation: {
          create: {
            name: employee.name,
            phone: employee.phone,
            birthDate: employee.birthDate,
            hireDate: employee.hireDate,
            terminationDate: employee.terminationDate,
          },
        },
        userRoles: {
          create: roleIds.map((roleId) => ({ roleId })),
        },
      },
      include: { employeeInformation: true },
    });

    return this.toEntity(createdUser);
  }

  async updateUser(user: User): Promise<User> {
    const employee = user.employeeInformation;

    const employeeData = employee
      ? {
          name: employee.name,
          phone: employee.phone,
          birthDate: employee.birthDate,
          hireDate: employee.hireDate,
          terminationDate: employee.terminationDate,
        }
      : undefined;

    const updatedUser = await this.prisma.users.update({
      where: { id: user.id },
      data: {
        username: user.username,
        email: user.email,
        password: user.password,
        employeeInformation: employeeData
          ? { upsert: { create: employeeData, update: employeeData } }
          : undefined,
      },
      include: { employeeInformation: true },
    });

    return this.toEntity(updatedUser);
  }

  async deleteUser(
    id: string,
    deletedAt: Date,
    terminationDate: Date | null,
  ): Promise<void> {
    await this.prisma.users.update({
      where: { id },
      data: {
        deletedAt,
        employeeInformation: terminationDate
          ? { update: { terminationDate } }
          : undefined,
      },
    });
  }

  private toEntity(user: PrismaUserWithEmployee): User {
    return new User({
      id: user.id,
      username: user.username,
      email: user.email,
      password: user.password,
      deletedAt: user.deletedAt,
      employeeInformation: user.employeeInformation
        ? this.toEmployeeEntity(user.employeeInformation)
        : null,
    });
  }

  private toEmployeeEntity(
    employee: PrismaEmployeeInformation,
  ): EmployeeInformation {
    return new EmployeeInformation({
      id: employee.id,
      name: employee.name,
      phone: employee.phone,
      birthDate: employee.birthDate,
      hireDate: employee.hireDate,
      terminationDate: employee.terminationDate,
    });
  }
}
