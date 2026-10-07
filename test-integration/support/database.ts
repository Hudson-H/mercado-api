import { Provider, Type } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from '../../src/prisma/prisma.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { getTestDatabaseUrl } from './test-database-url';
import { TRUNCATE_ALL_TABLES_SQL } from './truncate-sql';

export async function truncateAllTables(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(TRUNCATE_ALL_TABLES_SQL);
}

function createPrismaServiceWithTimeZone(timeZone: string): PrismaService {
  const url = new URL(getTestDatabaseUrl());
  url.searchParams.set('options', `-c TimeZone=${timeZone}`);

  const previousUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = url.toString();

  try {
    return new PrismaService();
  } finally {
    process.env.DATABASE_URL = previousUrl;
  }
}

export type TestDatabaseOptions = {
  providers?: Provider[];
  sessionTimeZone?: string;
};

export type TestDatabase<T> = {
  moduleRef: TestingModule;
  prisma: PrismaService;
  subject: T;
};

export async function createTestDatabase<T>(
  subject: Type<T>,
  options: TestDatabaseOptions = {},
): Promise<TestDatabase<T>> {
  const builder = Test.createTestingModule({
    imports: [PrismaModule],
    providers: [subject, ...(options.providers ?? [])],
  });

  const { sessionTimeZone } = options;

  if (sessionTimeZone) {
    builder.overrideProvider(PrismaService).useFactory({
      factory: () => createPrismaServiceWithTimeZone(sessionTimeZone),
    });
  }

  const moduleRef = await builder.compile();

  return {
    moduleRef,
    prisma: moduleRef.get(PrismaService),
    subject: moduleRef.get(subject),
  };
}
