import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import type { AuthenticatedUser } from '../auth/types/auth.types';
import { PaginatedResult } from '../common/types/pagination.types';
import { RoleName } from '../common/types/role.types';
import { Role } from '../roles/entities/role.entity';
import type { RoleRepository } from '../roles/repositories/roles.repository';
import { ROLES_REPOSITORY } from '../roles/repositories/roles.repository.token';
import { EmployeeInformation } from './entities/employee-information.entity';
import { User } from './entities/user.entity';
import type { UserRepository } from './repositories/users.repository';
import { USERS_REPOSITORY } from './repositories/users.repository.token';
import {
  EmployeeInformationChanges,
  MyUserChanges,
  UserChanges,
  UserProfile,
  UserReturn,
} from './types/user.types';

const ADMIN_ROLE: RoleName = 'ADMIN';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private userRepository: UserRepository,
    @Inject(ROLES_REPOSITORY)
    private roleRepository: RoleRepository,
    private configService: ConfigService,
  ) {}

  async createUser(
    user: User,
    roleIds: string[],
    requester: AuthenticatedUser,
  ): Promise<UserProfile> {
    const userAlreadyExist = await this.userRepository.getOneUserByEmail(
      user.email,
    );

    if (userAlreadyExist) {
      throw new ConflictException('Utilize outro email!');
    }

    this.validateEmployeeDates(user.employeeInformation!);

    const roles = await this.findRolesOrFail(roleIds);

    if (
      !this.isAdmin(requester) &&
      roles.some((role) => role.name === ADMIN_ROLE)
    ) {
      throw new ForbiddenException(
        'Apenas um administrador pode atribuir o cargo ADMIN.',
      );
    }

    user.password = await this.hashPassword(user.password);

    const createdUser = await this.userRepository.createUser(
      user,
      roles.map((role) => role.id!),
    );

    return this.toProfile(createdUser, roles);
  }

  async listUsers(
    take: number = 10,
    includeInactive: boolean = false,
    cursor?: string,
  ): Promise<PaginatedResult<UserReturn>> {
    const users = await this.userRepository.getManyUsersPaginated(
      take,
      includeInactive,
      cursor,
    );

    const hasNextPage = users.length > take;

    const data = hasNextPage ? users.slice(0, take) : users;

    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].id! : null;

    return {
      data,
      nextCursor,
    };
  }

  async getUser(id: string): Promise<UserProfile> {
    const user = await this.findUserOrFail(id);

    const roles = await this.roleRepository.getManyRolesByUserId(id);

    return this.toProfile(user, roles);
  }

  async updateUser(
    id: string,
    changes: UserChanges,
    requester: AuthenticatedUser,
  ): Promise<UserProfile> {
    const user = await this.findUserOrFail(id);

    const roles = await this.ensureCanManageUser(id, requester);

    if (changes.email && changes.email !== user.email) {
      const emailOwner = await this.userRepository.getOneUserByEmail(
        changes.email,
      );

      if (emailOwner && emailOwner.id !== id) {
        throw new ConflictException('Utilize outro email!');
      }
    }

    const updatedUser = await this.saveChanges(user, changes);

    return this.toProfile(updatedUser, roles);
  }

  async deleteUser(id: string, requester: AuthenticatedUser): Promise<void> {
    const user = await this.findUserOrFail(id);

    const roles = await this.ensureCanManageUser(id, requester);

    if (user.deletedAt) {
      throw new ConflictException('O usuário já foi excluído.');
    }

    if (roles.some((role) => role.name === ADMIN_ROLE)) {
      const activeAdmins =
        await this.roleRepository.countActiveUsersByRoleName(ADMIN_ROLE);

      if (activeAdmins <= 1) {
        throw new ConflictException(
          'Não é possível excluir o último administrador ativo.',
        );
      }
    }

    const now = new Date();

    const terminationDate = user.employeeInformation
      ? (user.employeeInformation.terminationDate ?? now)
      : null;

    await this.userRepository.deleteUser(id, now, terminationDate);
  }

  async updateMe(id: string, changes: MyUserChanges): Promise<UserProfile> {
    const user = await this.findUserOrFail(id);

    const updatedUser = await this.saveChanges(user, changes);

    const roles = await this.roleRepository.getManyRolesByUserId(id);

    return this.toProfile(updatedUser, roles);
  }

  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.findUserOrFail(id);

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!passwordMatches) {
      throw new BadRequestException('A senha atual está incorreta.');
    }

    user.password = await this.hashPassword(newPassword);

    await this.userRepository.updateUser(user);
  }

  private async findUserOrFail(id: string): Promise<User> {
    const user = await this.userRepository.getOneUserById(id);

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    return user;
  }

  private async findRolesOrFail(roleIds: string[]): Promise<Role[]> {
    const roles: Role[] = [];

    for (const roleId of new Set(roleIds)) {
      const role = await this.roleRepository.getOneRoleById(roleId);

      if (!role) {
        throw new NotFoundException('Role não encontrada.');
      }

      roles.push(role);
    }

    return roles;
  }

  private async ensureCanManageUser(
    targetUserId: string,
    requester: AuthenticatedUser,
  ): Promise<Role[]> {
    if (targetUserId === requester.id) {
      throw new ForbiddenException(
        'Use as rotas de /users/me para alterar os próprios dados.',
      );
    }

    const targetUserRoles: Role[] =
      await this.roleRepository.getManyRolesByUserId(targetUserId);

    if (
      !this.isAdmin(requester) &&
      targetUserRoles.some((role) => role.name === ADMIN_ROLE)
    ) {
      throw new ForbiddenException(
        'Apenas um administrador pode alterar ou excluir outro administrador.',
      );
    }

    return targetUserRoles;
  }

  private async saveChanges(user: User, changes: UserChanges): Promise<User> {
    const updatedUser = new User({
      id: user.id,
      username: changes.username ?? user.username,
      email: changes.email ?? user.email,
      password: user.password,
      deletedAt: user.deletedAt,
      employeeInformation: this.mergeEmployeeInformation(
        user.employeeInformation,
        changes,
      ),
    });

    return await this.userRepository.updateUser(updatedUser);
  }

  private mergeEmployeeInformation(
    current: EmployeeInformation | null,
    changes: EmployeeInformationChanges,
  ): EmployeeInformation | null {
    const hasChanges = [
      changes.name,
      changes.phone,
      changes.birthDate,
      changes.hireDate,
      changes.terminationDate,
    ].some((value) => value !== undefined);

    if (!hasChanges) {
      return current;
    }

    const name = changes.name ?? current?.name;
    const phone = changes.phone ?? current?.phone;
    const birthDate = changes.birthDate ?? current?.birthDate;
    const hireDate = changes.hireDate ?? current?.hireDate;

    if (!name || !phone || !birthDate || !hireDate) {
      throw new BadRequestException(
        'O usuário não tem dados de funcionário: informe nome, telefone, data de nascimento e data de contratação.',
      );
    }

    const employee = new EmployeeInformation({
      id: current?.id,
      name,
      phone,
      birthDate,
      hireDate,
      terminationDate: changes.terminationDate ?? current?.terminationDate,
    });

    this.validateEmployeeDates(employee);

    return employee;
  }

  private validateEmployeeDates(employee: EmployeeInformation): void {
    if (employee.birthDate.getTime() >= Date.now()) {
      throw new BadRequestException(
        'A data de nascimento deve estar no passado.',
      );
    }

    if (employee.hireDate.getTime() < employee.birthDate.getTime()) {
      throw new BadRequestException(
        'A data de contratação não pode ser anterior à data de nascimento.',
      );
    }

    if (
      employee.terminationDate &&
      employee.terminationDate.getTime() < employee.hireDate.getTime()
    ) {
      throw new BadRequestException(
        'A data de desligamento não pode ser anterior à data de contratação.',
      );
    }
  }

  private async hashPassword(password: string): Promise<string> {
    const saltRounds = Number(this.configService.get('SALT_ROUNDS') ?? 10);

    return await bcrypt.hash(password, saltRounds);
  }

  private isAdmin(requester: AuthenticatedUser): boolean {
    return requester.roles.includes(ADMIN_ROLE);
  }

  private toProfile(user: User, roles: Role[]): UserProfile {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      deletedAt: user.deletedAt,
      employeeInformation: user.employeeInformation,
      roles: roles.map((role) => ({
        id: role.id,
        name: role.name,
        description: role.description,
      })),
    };
  }
}
