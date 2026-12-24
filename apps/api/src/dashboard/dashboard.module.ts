import { BadRequestException, Body, Controller, Get, HttpCode, Inject, Module, Param, ParseIntPipe, Post } from '@nestjs/common';
import { alertStatusSchema, KPI_KEYS, kpiState, UNREVIEWED_AFTER_DAYS, type DashboardSummary, type KpiKey, type SessionUser } from '@cityinsight/shared';
import { notInArray, sql } from 'drizzle-orm';
import { CurrentUser, Roles } from '../auth/access.js';
import { DB, type Database } from '../db/db.module.js';
import { reports } from '../db/schema.js';
import { AlertsService } from './alerts.service.js';

const since = (days: number) => sql`${reports.createdAt} >= now() - make_interval(days => ${days})`;

@Controller('api')
@Roles('manager', 'admin')
export class DashboardController {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly alerts: AlertsService,
  ) {}

  /** Computed on each request, like the priority: there is nothing to keep in sync. */
  @Get('dashboard')
  async summary(): Promise<DashboardSummary> {
    const [totals] = await this.db
      .select({
        open: sql<number>`count(*)::int`,
        newLast7Days: sql<number>`count(*) filter (where ${since(7)})::int`,
        unreviewed: sql<number>`count(*) filter (where ${reports.status} = 'received' and not (${since(UNREVIEWED_AFTER_DAYS)}))::int`,
        simulatedOpen: sql<number>`count(*) filter (where ${reports.isSimulated})::int`,
      })
      .from(reports)
      .where(notInArray(reports.status, ['resolved', 'discarded']));

    const alerts = await this.alerts.active();
    const { simulatedOpen, ...counts } = totals!;
    const values: Record<KpiKey, number> = { ...counts, alerts: alerts.length };
    const kpis = KPI_KEYS.map((key) => ({ key, value: values[key], state: kpiState(key, values[key]) }));
    return { kpis, simulatedOpen, alerts };
  }

  @Post('alerts/:categoryId/status')
  @HttpCode(204)
  async changeAlert(@Param('categoryId', ParseIntPipe) categoryId: number, @Body() body: unknown, @CurrentUser() user: SessionUser) {
    const input = alertStatusSchema.safeParse(body);
    if (!input.success) throw new BadRequestException();
    await this.alerts.changeStatus(categoryId, input.data.status, user.id);
  }
}

@Module({ controllers: [DashboardController], providers: [AlertsService] })
export class DashboardModule {}
