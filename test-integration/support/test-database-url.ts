const DEFAULT_TEST_DATABASE_URL =
  'postgresql://postgres:postgres@localhost:5433/mercado_test?schema=public';

export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL;
  const databaseName = new URL(url).pathname.slice(1);

  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `TEST_DATABASE_URL deve apontar para um banco terminado em "_test" (recebido: "${databaseName}"). Os testes de integração apagam todas as tabelas.`,
    );
  }

  return url;
}
