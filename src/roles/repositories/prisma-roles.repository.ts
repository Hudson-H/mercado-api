import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LastActiveRoleHolderError } from '../entities/last-active-role-holder.error';
import { Role } from '../entities/role.entity';
import { RoleReturn } from '../types/role.types';
import { RoleRepository } from './roles.repository';

@Injectable()
export class PrismaRolesRepository implements RoleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOneRoleById(id: string): Promise<Role | null> {
    return await this.prisma.roles.findUnique({
      where: { id },
    });
  }

  async getOneRoleByName(name: string): Promise<Role | null> {
    return await this.prisma.roles.findUnique({
      where: { name },
    });
  }

  async getManyRolesPaginated(
    take: number,
    cursor?: string,
  ): Promise<RoleReturn[] | []> {
    return await this.prisma.roles.findMany({
      take: take + 1,
      skip: cursor ? 1 : undefined,
      cursor: cursor ? { id: cursor } : undefined,
    });
  }

  async getManyRolesByUserId(userId: string): Promise<Role[] | []> {
    return await this.prisma.roles.findMany({
      where: { userRoles: { some: { userId } } },
    });
  }

  async countActiveUsersByRoleName(name: string): Promise<number> {
    return await this.prisma.users.count({
      where: {
        deletedAt: null,
        userRoles: { some: { role: { name } } },
      },
    });
  }

  async createRole(role: Role): Promise<Role> {
    return await this.prisma.roles.create({
      data: {
        name: role.name,
        description: role.description,
      },
    });
  }

  async createUserRole(userId: string, roleId: string): Promise<void> {
    await this.prisma.userRoles.create({
      data: { userId, roleId },
    });
  }

  async deleteUserRole(userId: string, roleId: string): Promise<void> {
    await this.prisma.userRoles.delete({
      where: { userId_roleId: { userId, roleId } },
    });
  }

  async deleteUserRoleKeepingActiveHolder(
    userId: string,
    roleId: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM roles WHERE id = ${roleId}::uuid FOR UPDATE`;

      const otherActiveHolders = await tx.users.count({
        where: {
          id: { not: userId },
          deletedAt: null,
          userRoles: { some: { roleId } },
        },
      });

      if (otherActiveHolders === 0) {
        throw new LastActiveRoleHolderError(roleId);
      }

      await tx.userRoles.delete({
        where: { userId_roleId: { userId, roleId } },
      });
    });
  }
}
