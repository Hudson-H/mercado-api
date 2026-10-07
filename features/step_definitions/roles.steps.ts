import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { AuthenticatedUser } from '../../src/auth/types/auth.types';
import { RolesService } from '../../src/roles/roles.service';
import { captureError } from '../support/capture-error';
import {
  addUser,
  buildRoleRepository,
  buildUserRepository,
  findRole,
  findUser,
  requesterWithRole,
  setRoles,
  UsersWorld,
} from '../support/in-memory-users';

function buildService(world: UsersWorld): RolesService {
  return new RolesService(
    buildRoleRepository(world),
    buildUserRepository(world),
  );
}

Given(
  'que existem os cargos {string}',
  function (this: UsersWorld, roleNames: string) {
    setRoles(this, roleNames);
  },
);

Given(
  'que existe o funcionário {string} sem cargos',
  function (this: UsersWorld, username: string) {
    addUser(this, username);
  },
);

Given(
  'que {string} tem o cargo {string}',
  function (this: UsersWorld, username: string, roleName: string) {
    this.userRoles
      .get(findUser(this, username).id!)!
      .push(findRole(this, roleName));
  },
);

When(
  'um {string} atribuir o cargo {string} a {string}',
  async function (
    this: UsersWorld,
    requesterRole: string,
    roleName: string,
    username: string,
  ) {
    await captureError(this, () =>
      buildService(this).assignRoleToUser(
        findUser(this, username).id!,
        findRole(this, roleName).id!,
        requesterWithRole(requesterRole),
      ),
    );
  },
);

When(
  '{string} atribuir a si mesmo o cargo {string}',
  async function (this: UsersWorld, username: string, roleName: string) {
    const user = findUser(this, username);
    const requester: AuthenticatedUser = {
      id: user.id!,
      email: user.email,
      roles: this.userRoles.get(user.id!)!.map((role) => role.name),
    };

    await captureError(this, () =>
      buildService(this).assignRoleToUser(
        user.id!,
        findRole(this, roleName).id!,
        requester,
      ),
    );
  },
);

When(
  'um {string} remover o cargo {string} de {string}',
  async function (
    this: UsersWorld,
    requesterRole: string,
    roleName: string,
    username: string,
  ) {
    await captureError(this, () =>
      buildService(this).removeRoleFromUser(
        findUser(this, username).id!,
        findRole(this, roleName).id!,
        requesterWithRole(requesterRole),
      ),
    );
  },
);

Then(
  '{string} passa a ter o cargo {string}',
  function (this: UsersWorld, username: string, roleName: string) {
    assert.equal(this.error, undefined);
    const roles = this.userRoles.get(findUser(this, username).id!)!;
    assert.ok(roles.some((role) => role.name === roleName));
  },
);
