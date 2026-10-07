import { execSync } from 'node:child_process';
import { getTestDatabaseUrl } from './test-database-url';
import { TRUNCATE_ALL_TABLES_SQL } from './truncate-sql';

export default function globalTeardown(): void {
  execSync('npx prisma db execute --stdin', {
    input: TRUNCATE_ALL_TABLES_SQL,
    env: {
      ...process.env,
      DATABASE_URL: getTestDatabaseUrl(),
      PRISMA_HIDE_UPDATE_MESSAGE: '1',
    },
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}
