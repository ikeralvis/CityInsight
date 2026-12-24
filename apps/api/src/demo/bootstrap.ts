import { Logger, type INestApplicationContext } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { AuthService } from '../auth/auth.service.js';
import { DB, type Database } from '../db/db.module.js';
import { reports, users } from '../db/schema.js';
import { seedDemo } from './seed.js';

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
    const [any] = await db.select({ id: reports.id }).from(reports).where(eq(reports.isSimulated, true)).limit(1);
    if (!any) logger.log(`${await seedDemo(db)} simulated reports created`);
  }
}
