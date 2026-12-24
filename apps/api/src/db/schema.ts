import { type AnyPgColumn, boolean, geometry, index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const reportStatus = pgEnum('report_status', [
  'received',
  'in_review',
  'accepted',
  'resolved',
  'discarded',
]);

export const urgency = pgEnum('urgency', ['low', 'medium', 'high']);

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
    photoKey: text('photo_key'),
    // Citizen's optional contact, only for status e-mails.
    email: text('email'),
    // Staff reports only (HU-04). No author means a citizen report.
    authorId: uuid('author_id').references((): AnyPgColumn => users.id),
    observedUrgency: urgency('observed_urgency'),
    actionTaken: text('action_taken'),
    // Written by staff for the public page (HU-16). Empty means not published.
    // Set by a manager, replaces the computed priority (HU-10).
    manualPriority: integer('manual_priority'),
    publicZone: text('public_zone'),
    publicNote: text('public_note'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    publishedBy: uuid('published_by').references((): AnyPgColumn => users.id, { onDelete: 'set null' }),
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

/** One-use links to choose a password (HU-05). */
export const passwordTokens = pgTable('password_token', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

/** Latest copy of each open dataset. Importing replaces it, so nothing is duplicated (HU-12). */
export const datasets = pgTable('dataset', {
  key: text('key').primaryKey(),
  features: jsonb('features').notNull(),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull(),
});

export const statusChanges = pgTable(
  'status_change',
  {
    id: serial('id').primaryKey(),
    reportId: uuid('report_id')
      .notNull()
      .references(() => reports.id, { onDelete: 'cascade' }),
    fromStatus: reportStatus('from_status').notNull(),
    toStatus: reportStatus('to_status').notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('status_change_report_idx').on(table.reportId)],
);

export const alertStatus = pgEnum('alert_status', ['new', 'acknowledged', 'in_action', 'closed']);

/** What staff did with a category's alert. The alert itself is computed; its state is the latest row (ADR 0011). */
export const alertChanges = pgTable('alert_change', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  status: alertStatus('status').notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** One pending access link per email (ADR 0013). */
export const citizenLinks = pgTable('citizen_link', {
  email: text('email').primaryKey(),
  tokenHash: text('token_hash').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const citizenSessions = pgTable('citizen_session', {
  tokenHash: text('token_hash').primaryKey(),
  email: text('email').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});
