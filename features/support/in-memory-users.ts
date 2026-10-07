import { World } from '@cucumber/cucumber';
import * as bcrypt from 'bcrypt';
import type { AuthenticatedUser } from '../../src/auth/types/auth.types';
import { Role } from '../../src/roles/entities/role.entity';
import type { RoleRepository } from '../../src/roles/repositories/roles.repository';
import { EmployeeInformation } from '../../src/users/entities/employee-information.entity';
import { User } from '../../src/users/entities/user.entity';
import type { UserRepository } from '../../src/users/repositories/users.repository';
import { paginate } from './paginate';

export const INITIAL_PASSWORD = 'senha-inicial';

const INITIAL_PASSWORD_HASH = bcrypt.hashSync(INITIAL_PASSWORD, 4);

export interface UsersWorld extends World {
  roles: Role[];
  users: User[];
  userRoles: Map<string, Role[]>;
  error?: unknown;
}

export function userId(username: string): string {
  return `${username}-id`;
}

export function findRole(world: UsersWorld, name: string): Role {
  return world.roles.find((role) => role.name === name)!;
}

export function findUser(world: UsersWorld, username: string): User {
  return world.users.find((user) => user.username === username)!;
}

export function setRoles(world: UsersWorld, roleNames: string): void {
  world.roles = roleNames.split(',').map(
    (name) =>
      new Role({
        id: `${name.trim()}-id`,
        name: name.trim(),
        description: '',
      }),
  );
  world.users = [];
  world.userRoles = new Map();
}

export function addUser(world: UsersWorld, username: string): User {
  const user = new User({
    id: userId(username),
    username,
    email: `${username}@mercado.com`,
    password: INITIAL_PASSWORD_HASH,
    employeeInformation: new EmployeeInformation({
      name: username,
      phone: '11999990000',
      birthDate: new Date('1990-01-01'),
      hireDate: new Date('2020-01-01'),
    }),
  });
  world.users.push(user);
  world.userRoles.set(user.id!, []);

  return user;
}

export function requesterWithRole(roleName: string): AuthenticatedUser {
  return { id: 'requester-id', email: 'gestor@mercado.com', roles: [roleName] };
}

export function buildUserRepository(world: UsersWorld): UserRepository {
  return {
    getOneUserById: (id: string) =>
      Promise.resolve(world.users.find((user) => user.id === id) ?? null),
    getOneUserByEmail: (email: string) =>
      Promise.resolve(world.users.find((user) => user.email === email) ?? null),
    getManyUsersPaginated: (
      take: number,
      includeInactive: boolean,
      cursor?: string,
    ) =>
      Promise.resolve(
        paginate(
          world.users.filter((user) => includeInactive || !user.deletedAt),
          take,
          cursor,
        ),
      ),
    createUser: (user: User, roleIds: string[]) => {
      const created = new User({ ...user, id: userId(user.username) });
      world.users.push(created);
      world.userRoles.set(
        created.id!,
        world.roles.filter((role) => roleIds.includes(role.id!)),
      );
      return Promise.resolve(created);
    },
    updateUser: (user: User) => {
      world.users = world.users.map((current) =>
        current.id === user.id ? user : current,
      );
      return Promise.resolve(user);
    },
    deleteUser: (id: string, deletedAt: Date, terminationDate: Date | null) => {
      const user = world.users.find((current) => current.id === id)!;
      user.deletedAt = deletedAt;
      if (user.employeeInformation) {
        user.employeeInformation.terminationDate = terminationDate;
      }
      return Promise.resolve();
    },
  };
}

export function buildRoleRepository(world: UsersWorld): RoleRepository {
  return {
    getOneRoleById: (id: string) =>
      Promise.resolve(world.roles.find((role) => role.id === id) ?? null),
    getManyRolesByUserId: (id: string) =>
      Promise.resolve([...(world.userRoles.get(id) ?? [])]),
    countActiveUsersByRoleName: (name: string) =>
      Promise.resolve(
        world.users.filter(
          (user) =>
            !user.deletedAt &&
            world.userRoles.get(user.id!)?.some((role) => role.name === name),
        ).length,
      ),
    createUserRole: (id: string, roleId: string) => {
      world.userRoles.get(id)!.push(world.roles.find((r) => r.id === roleId)!);
      return Promise.resolve();
    },
    deleteUserRole: (id: string, roleId: string) => {
      world.userRoles.set(
        id,
        world.userRoles.get(id)!.filter((role) => role.id !== roleId),
      );
      return Promise.resolve();
    },
    deleteUserRoleKeepingActiveHolder: (id: string, roleId: string) => {
      world.userRoles.set(
        id,
        world.userRoles.get(id)!.filter((role) => role.id !== roleId),
      );
      return Promise.resolve();
    },
  } as unknown as RoleRepository;
}
