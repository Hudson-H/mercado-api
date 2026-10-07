import { Then, World } from '@cucumber/cucumber';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import assert from 'node:assert/strict';
import type { PaginatedResult } from '../../src/common/types/pagination.types';

interface CommonWorld extends World {
  error?: unknown;
  page?: PaginatedResult<unknown>;
}

Then(
  'a operação é proibida com a mensagem {string}',
  function (this: CommonWorld, message: string) {
    assert.ok(this.error instanceof ForbiddenException);
    assert.equal(this.error.message, message);
  },
);

Then(
  'a operação é recusada por conflito com a mensagem {string}',
  function (this: CommonWorld, message: string) {
    assert.ok(this.error instanceof ConflictException);
    assert.equal(this.error.message, message);
  },
);

Then(
  'a operação é rejeitada com a mensagem {string}',
  function (this: CommonWorld, message: string) {
    assert.ok(this.error instanceof BadRequestException);
    assert.equal(this.error.message, message);
  },
);

Then(
  'o registro não é encontrado com a mensagem {string}',
  function (this: CommonWorld, message: string) {
    assert.ok(this.error instanceof NotFoundException);
    assert.equal(this.error.message, message);
  },
);

Then('há uma próxima página', function (this: CommonWorld) {
  assert.notEqual(this.page?.nextCursor, null);
});

Then('não há próxima página', function (this: CommonWorld) {
  assert.equal(this.page?.nextCursor, null);
});
