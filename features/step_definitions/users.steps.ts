import { Given, Then, When } from '@cucumber/cucumber';
import { ConfigService } from '@nestjs/config';
import assert from 'node:assert/strict';
import * as bcrypt from 'bcrypt';
import type { AuthenticatedUser } from '../../src/auth/types/auth.types';
import type { PaginatedResult } from '../../src/common/types/pagination.types';
import { EmployeeInformation } from '../../src/users/entities/employee-information.entity';
import { User } from '../../src/users/entities/user.entity';
import type { UserProfile, UserReturn } from '../../src/users/types/user.types';
import { UsersService } from '../../src/users/users.service';
import { captureError } from '../support/capture-error';
import {
  buildRoleRepository,
  buildUserRepository,
  findRole,
  findUser,
  requesterWithRole,
  userId,
  UsersWorld,
} from '../support/in-memory-users';

const NEW_PASSWORD = 'nova-senha';

interface UserManagementWorld extends UsersWorld {
  page?: PaginatedResult<UserReturn>;
  profile?: UserProfile;
}

function buildService(world: UsersWorld): UsersService {
  const configService = { get: () => '4' } as unknown as ConfigService;

  return new UsersService(
    buildUserRepository(world),
    buildRoleRepository(world),
    configService,
  );
}

function selfRequester(world: UsersWorld, username: string): AuthenticatedUser {
  const user = findUser(world, username);

  return { id: user.id!, email: user.email, roles: [] };
}

function newEmployee(username: string, hireDate: string): User {
  return new User({
    username,
    email: `${username}@mercado.com`,
    password: 'senha-inicial',
    employeeInformation: new EmployeeInformation({
      name: username,
      phone: '11999990000',
      birthDate: new Date('1995-05-10'),
      hireDate: new Date(hireDate),
    }),
  });
}

Given(
  'que {string} está inativo',
  function (this: UsersWorld, username: string) {
    findUser(this, username).deletedAt = new Date('2026-09-01');
  },
);

When(
  'um {string} cadastrar o funcionário {string} com o cargo {string}',
  async function (
    this: UsersWorld,
    requesterRole: string,
    username: string,
    roleName: string,
  ) {
    await captureError(this, () =>
      buildService(this).createUser(
        newEmployee(username, '2024-01-01'),
        [findRole(this, roleName).id!],
        requesterWithRole(requesterRole),
      ),
    );
  },
);

When(
  'um {string} cadastrar o funcionário {string} contratado antes de nascer',
  async function (this: UsersWorld, requesterRole: string, username: string) {
    await captureError(this, () =>
      buildService(this).createUser(
        newEmployee(username, '1990-01-01'),
        [],
        requesterWithRole(requesterRole),
      ),
    );
  },
);

When(
  'a lista de usuários for consultada',
  async function (this: UserManagementWorld) {
    this.page = await buildService(this).listUsers(10, false);
  },
);

When(
  'a lista de usuários for consultada incluindo inativos',
  async function (this: UserManagementWorld) {
    this.page = await buildService(this).listUsers(10, true);
  },
);

When(
  'a lista de usuários for consultada incluindo inativos com {int} por página',
  async function (this: UserManagementWorld, take: number) {
    this.page = await buildService(this).listUsers(take, true);
  },
);

When(
  'o perfil de {string} for consultado',
  async function (this: UserManagementWorld, username: string) {
    this.profile = await captureError(this, () =>
      buildService(this).getUser(userId(username)),
    );
  },
);

When(
  '{string} consultar os próprios dados',
  async function (this: UserManagementWorld, username: string) {
    this.profile = await buildService(this).getUser(
      selfRequester(this, username).id,
    );
  },
);

When(
  'um {string} alterar o nome de {string} para {string}',
  async function (
    this: UsersWorld,
    requesterRole: string,
    username: string,
    name: string,
  ) {
    await captureError(this, () =>
      buildService(this).updateUser(
        userId(username),
        { name },
        requesterWithRole(requesterRole),
      ),
    );
  },
);

When(
  'um {string} alterar o email de {string} para {string}',
  async function (
    this: UsersWorld,
    requesterRole: string,
    username: string,
    email: string,
  ) {
    await captureError(this, () =>
      buildService(this).updateUser(
        userId(username),
        { email },
        requesterWithRole(requesterRole),
      ),
    );
  },
);

When(
  '{string} alterar o próprio cadastro pela gestão de usuários',
  async function (this: UsersWorld, username: string) {
    await captureError(this, () =>
      buildService(this).updateUser(
        userId(username),
        { name: 'Outro nome' },
        selfRequester(this, username),
      ),
    );
  },
);

When(
  'um {string} excluir {string}',
  async function (this: UsersWorld, requesterRole: string, username: string) {
    await captureError(this, () =>
      buildService(this).deleteUser(
        userId(username),
        requesterWithRole(requesterRole),
      ),
    );
  },
);

When(
  '{string} alterar os próprios dados para o usuário {string} e o telefone {string}',
  async function (
    this: UsersWorld,
    username: string,
    newUsername: string,
    phone: string,
  ) {
    await buildService(this).updateMe(userId(username), {
      username: newUsername,
      phone,
    });
  },
);

When(
  '{string} trocar a senha informando a senha atual {string}',
  async function (this: UsersWorld, username: string, currentPassword: string) {
    await captureError(this, () =>
      buildService(this).changePassword(
        userId(username),
        currentPassword,
        NEW_PASSWORD,
      ),
    );
  },
);

Then(
  'a senha de {string} é guardada criptografada',
  function (this: UsersWorld, username: string) {
    const { password } = findUser(this, username);

    assert.notEqual(password, 'senha-inicial');
    assert.ok(bcrypt.compareSync('senha-inicial', password));
  },
);

Then(
  'a página traz os usuários {string}',
  function (this: UserManagementWorld, usernames: string) {
    assert.deepEqual(
      this.page!.data.map((user) => user.username),
      usernames.split(',').map((name) => name.trim()),
    );
  },
);

Then(
  'o perfil traz os cargos {string} sem expor a senha',
  function (this: UserManagementWorld, roleNames: string) {
    assert.deepEqual(
      this.profile!.roles.map((role) => role.name),
      roleNames.split(',').map((name) => name.trim()),
    );
    assert.ok(this.profile!.employeeInformation);
    assert.ok(!('password' in this.profile!));
  },
);

Then(
  'o nome de funcionário de {string} passa a ser {string}',
  function (this: UsersWorld, username: string, name: string) {
    assert.equal(this.error, undefined);
    assert.equal(findUser(this, username).employeeInformation!.name, name);
  },
);

Then(
  '{string} fica inativo com data de desligamento',
  function (this: UsersWorld, username: string) {
    assert.equal(this.error, undefined);
    const user = findUser(this, username);

    assert.ok(user.deletedAt);
    assert.ok(user.employeeInformation!.terminationDate);
  },
);

Then(
  'os dados de {string} passam a ter o usuário {string} e o telefone {string}',
  function (
    this: UsersWorld,
    username: string,
    newUsername: string,
    phone: string,
  ) {
    const user = this.users.find((u) => u.id === userId(username))!;

    assert.equal(user.username, newUsername);
    assert.equal(user.employeeInformation!.phone, phone);
  },
);

Then(
  'a nova senha de {string} passa a valer',
  function (this: UsersWorld, username: string) {
    assert.equal(this.error, undefined);
    assert.ok(
      bcrypt.compareSync(NEW_PASSWORD, findUser(this, username).password),
    );
  },
);
