import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginatedResult } from '../common/types/pagination.types';
import type { UserRepository } from '../users/repositories/users.repository';
import { USERS_REPOSITORY } from '../users/repositories/users.repository.token';
import { Role } from './entities/role.entity';
import type { RoleRepository } from './repositories/roles.repository';
import { ROLES_REPOSITORY } from './repositories/roles.repository.token';
import { RoleReturn } from './types/role.types';

@Injectable()
export class RolesService {
  constructor(
    @Inject(ROLES_REPOSITORY)
    private roleRepository: RoleRepository,
    @Inject(USERS_REPOSITORY)
    private userRepository: UserRepository,
  ) {}

  async createRole(role: Role): Promise<Role> {
    const roleAlreadyExist = await this.roleRepository.getOneRoleByName(
      role.name,
    );

    if (roleAlreadyExist) {
      throw new ConflictException('Já existe uma role com esse nome.');
    }

    return await this.roleRepository.createRole(role);
  }

  async listRoles(
    take: number = 10,
    cursor?: string,
  ): Promise<PaginatedResult<RoleReturn>> {
    const roles = await this.roleRepository.getManyRolesPaginated(take, cursor);

    const hasNextPage = roles.length > take;

    const data = hasNextPage ? roles.slice(0, take) : roles;

    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].id! : null;

    return {
      data,
      nextCursor,
    };
  }

  async listUserRoles(userId: string): Promise<Role[] | []> {
    const user = await this.userRepository.getOneUserById(userId);

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    return await this.roleRepository.getManyRolesByUserId(userId);
  }

  async assignRoleToUser(userId: string, roleId: string): Promise<void> {
    const user = await this.userRepository.getOneUserById(userId);

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    const role = await this.roleRepository.getOneRoleById(roleId);

    if (!role) {
      throw new NotFoundException('Role não encontrada.');
    }

    const userRoles: Role[] =
      await this.roleRepository.getManyRolesByUserId(userId);

    const userAlreadyHasRole = userRoles.some(
      (userRole) => userRole.id === roleId,
    );

    if (userAlreadyHasRole) {
      throw new ConflictException('O usuário já possui essa role.');
    }

    await this.roleRepository.createUserRole(userId, roleId);
  }

  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    const userRoles: Role[] =
      await this.roleRepository.getManyRolesByUserId(userId);

    const userHasRole = userRoles.some((userRole) => userRole.id === roleId);

    if (!userHasRole) {
      throw new NotFoundException('O usuário não possui essa role.');
    }

    await this.roleRepository.deleteUserRole(userId, roleId);
  }
}
