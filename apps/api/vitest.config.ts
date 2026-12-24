import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Tests use the database of `docker compose up db`, published on port 5433.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);
process.env.DATABASE_URL ??= `postgres://cityinsight:${process.env.POSTGRES_PASSWORD}@localhost:5433/cityinsight`;

export default defineConfig({
  // One file at a time: they share the database and its migrations.
  test: { globals: true, include: ['test/**/*.e2e-spec.ts', 'test/**/*.spec.ts'], fileParallelism: false },
});
