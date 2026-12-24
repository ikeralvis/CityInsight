import { Logger, type INestApplicationContext } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { AuthService } from '../auth/auth.service.js';
import { DB, type Database } from '../db/db.module.js';
import { datasets, reports, users } from '../db/schema.js';
import { seedDemo } from './seed.js';
import noise from './snapshot/noise.json' with { type: 'json' };
import traffic from './snapshot/traffic.json' with { type: 'json' };

/**
 * For hosts without a shell (Render free): the first administrator and the demo
 * data come from environment variables. Neither overwrites what already exists.
 */
export async function bootstrapDemo(app: INestApplicationContext) {
  const db = app.get<Database>(DB);
  const logger = new Logger('Bootstrap');
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (email && password) {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (!existing) {
      await app.get(AuthService).saveUser(email, 'admin', password);
      logger.log('First administrator created');
    }
  }
  if (process.env.SEED_DEMO === 'true') {
    // bilbao.eus refuses downloads from some clouds. A dated copy of its open
    // data (CC BY 3.0 ES) keeps the map usable; a live import replaces it.
    for (const [key, copy] of Object.entries({ noise, traffic })) {
      await db.insert(datasets).values({ key, features: copy.features, fetchedAt: new Date(copy.fetchedAt) }).onConflictDoNothing();
    }
    const [any] = await db.select({ id: reports.id }).from(reports).where(eq(reports.isSimulated, true)).limit(1);
    if (!any) logger.log(`${await seedDemo(db)} simulated reports created`);
  }
}
