import { Role } from '../entities/role.entity';
import { RoleReturn } from '../types/role.types';

export interface RoleRepository {
  getOneRoleById(id: string): Promise<Role | null>;

  getOneRoleByName(name: string): Promise<Role | null>;

  getManyRolesPaginated(
    take: number,
    cursor?: string,
  ): Promise<RoleReturn[] | []>;

  getManyRolesByUserId(userId: string): Promise<Role[] | []>;

  countActiveUsersByRoleName(name: string): Promise<number>;

  createRole(role: Role): Promise<Role>;

  createUserRole(userId: string, roleId: string): Promise<void>;

  deleteUserRole(userId: string, roleId: string): Promise<void>;

  deleteUserRoleKeepingActiveHolder(
    userId: string,
    roleId: string,
  ): Promise<void>;
}
