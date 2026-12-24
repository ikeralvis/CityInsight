import { geometry, index, integer, pgEnum, pgTable, serial, text, timestamp, uuid } from 'drizzle-orm/pg-core';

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
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('report_location_idx').using('gist', table.location)],
);
