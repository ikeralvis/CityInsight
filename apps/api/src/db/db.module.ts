import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export const DB = Symbol('DB');
const POOL = Symbol('POOL');

export type Database = NodePgDatabase;

/** Resolves to apps/api/drizzle both from src/ (tests) and dist/ (production). */
const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

@Global()
@Module({
  providers: [
    {
      provide: POOL,
      useFactory: () => {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) throw new Error('DATABASE_URL is required');
        return new pg.Pool({ connectionString });
      },
    },
    {
      provide: DB,
      inject: [POOL],
      useFactory: async (pool: pg.Pool) => {
        const db = drizzle(pool);
        await migrate(db, { migrationsFolder });
        return db;
      },
    },
  ],
  exports: [DB],
})
export class DbModule implements OnApplicationShutdown {
  constructor(@Inject(POOL) private readonly pool: pg.Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
