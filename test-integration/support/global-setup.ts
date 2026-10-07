import { execSync } from 'node:child_process';
import { getTestDatabaseUrl } from './test-database-url';

export default function globalSetup(): void {
  execSync('npx prisma migrate deploy', {
    env: {
      ...process.env,
      DATABASE_URL: getTestDatabaseUrl(),
      PRISMA_HIDE_UPDATE_MESSAGE: '1',
    },
    stdio: 'inherit',
  });
}
