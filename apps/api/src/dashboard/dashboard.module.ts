import { Controller, Get, Inject, Module } from '@nestjs/common';
import { ALERT_THRESHOLD, ALERT_WINDOW_DAYS, type DashboardSummary } from '@cityinsight/shared';
import { and, desc, eq, notInArray, sql } from 'drizzle-orm';
import { Roles } from '../auth/access.js';
import { DB, type Database } from '../db/db.module.js';
import { categories, reports } from '../db/schema.js';

const open = notInArray(reports.status, ['resolved', 'discarded']);
const since = (days: number) => sql`${reports.createdAt} >= now() - make_interval(days => ${days})`;

@Controller('api/dashboard')
@Roles('manager', 'admin')
export class DashboardController {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Computed on each request, like the priority: there is nothing to keep in sync. */
  @Get()
  async summary(): Promise<DashboardSummary> {
    const [totals] = await this.db
      .select({
        open: sql<number>`count(*)::int`,
        newLast7Days: sql<number>`count(*) filter (where ${since(7)})::int`,
        simulatedOpen: sql<number>`count(*) filter (where ${reports.isSimulated})::int`,
      })
      .from(reports)
      .where(open);

    const count = sql<number>`count(*)::int`;
    const alerts = await this.db
      .select({
        categoryId: categories.id,
        categorySlug: categories.slug,
        count,
        simulated: sql<number>`count(*) filter (where ${reports.isSimulated})::int`,
        latestAt: sql<string>`max(${reports.createdAt})`,
      })
      .from(reports)
      .innerJoin(categories, eq(categories.id, reports.categoryId))
      .where(and(open, since(ALERT_WINDOW_DAYS)))
      .groupBy(categories.id)
      .having(sql`count(*) >= ${ALERT_THRESHOLD}`)
      .orderBy(desc(count), desc(categories.weight));

    return { ...totals!, alerts: alerts.map((a) => ({ ...a, latestAt: new Date(a.latestAt).toISOString() })) };
  }
}

@Module({ controllers: [DashboardController] })
export class DashboardModule {}
