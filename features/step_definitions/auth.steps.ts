import { Given, Then, When, World } from '@cucumber/cucumber';
import { UnauthorizedException } from '@nestjs/common';
import assert from 'node:assert/strict';
import * as bcrypt from 'bcrypt';
import { LocalStrategy } from '../../src/auth/strategies/local.strategy';
import type { AuthenticatedUser } from '../../src/auth/types/auth.types';
import { Role } from '../../src/roles/entities/role.entity';
import type { RoleRepository } from '../../src/roles/repositories/roles.repository';
import { User } from '../../src/users/entities/user.entity';
import type { UserRepository } from '../../src/users/repositories/users.repository';

const CORRECT_PASSWORD = 'senha-correta';
const CORRECT_PASSWORD_HASH = bcrypt.hashSync(CORRECT_PASSWORD, 4);

interface LoginWorld extends World {
  user: User;
  roles: Role[];
  result?: AuthenticatedUser;
  error?: unknown;
}

Given(
  'que existe o usuário {string} com o cargo {string}',
  function (this: LoginWorld, email: string, roleName: string) {
    this.user = new User({
      id: 'user-id',
      username: 'usuario',
      email,
      password: CORRECT_PASSWORD_HASH,
    });
    this.roles = [new Role({ id: 'role-id', name: roleName, description: '' })];
  },
);

Given('que o usuário foi desativado', function (this: LoginWorld) {
  this.user.deletedAt = new Date('2026-09-01');
});

When(
  'ele fizer login com a senha {string}',
  async function (this: LoginWorld, password: string) {
    const userRepository = {
      getOneUserByEmail: (email: string) =>
        Promise.resolve(email === this.user.email ? this.user : null),
    } as unknown as UserRepository;

    const roleRepository = {
      getManyRolesByUserId: () => Promise.resolve(this.roles),
    } as unknown as RoleRepository;

    const strategy = new LocalStrategy(userRepository, roleRepository);

    try {
      this.result = await strategy.validate(this.user.email, password);
    } catch (error) {
      this.error = error;
    }
  },
);

Then(
  'o login é aceito com os cargos {string}',
  function (this: LoginWorld, roleNames: string) {
    assert.equal(this.error, undefined);
    assert.deepEqual(this.result, {
      id: this.user.id,
      email: this.user.email,
      roles: roleNames.split(',').map((name) => name.trim()),
    });
  },
);

Then(
  'o login é recusado com a mensagem {string}',
  function (this: LoginWorld, message: string) {
    assert.ok(this.error instanceof UnauthorizedException);
    assert.equal(this.error.message, message);
  },
);
