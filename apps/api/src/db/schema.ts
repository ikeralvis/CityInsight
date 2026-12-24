import { boolean, geometry, index, integer, pgEnum, pgTable, serial, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const reportStatus = pgEnum('report_status', [
  'received',
  'in_review',
  'accepted',
  'resolved',
  'discarded',
]);

export const categories = pgTable('category', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  weight: integer('weight').notNull(),
});

export const reports = pgTable(
  'report',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id),
    description: text('description').notNull(),
    // x = longitude, y = latitude (WGS 84)
    location: geometry('location', { type: 'point', mode: 'xy', srid: 4326 }).notNull(),
    status: reportStatus('status').notNull().default('received'),
    // Demo data, shown as such in the backoffice (RNF-07).
    isSimulated: boolean('is_simulated').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('report_location_idx').using('gist', table.location)],
);

export const userRole = pgEnum('user_role', ['worker', 'manager', 'admin']);

export const users = pgTable('app_user', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull(),
  active: boolean('active').notNull().default(true),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
});

export const sessions = pgTable('session', {
  // SHA-256 of the cookie token: a leaked table does not give usable sessions.
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});
