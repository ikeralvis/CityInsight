import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ALERT_THRESHOLD, ALERT_TRANSITIONS, ALERT_WINDOW_DAYS, type AlertStatus, type CategoryAlert } from '@cityinsight/shared';
import { sql } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module.js';
import { alertChanges } from '../db/schema.js';

interface Row extends Record<string, unknown> {
  categoryId: number;
  categorySlug: string;
  status: AlertStatus;
  count: number;
  simulated: number;
  latestAt: string | null;
}

@Injectable()
export class AlertsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /**
   * A category is alerting when it has enough open reports since its alert was
   * last closed, or while staff are still following it.
   */
  async active(): Promise<CategoryAlert[]> {
    const { rows } = await this.db.execute<Row>(sql`
      with last as (
        select distinct on (category_id) category_id, status, created_at
        from alert_change order by category_id, id desc
      )
      select c.id as "categoryId", c.slug as "categorySlug",
        case when l.status is null or l.status = 'closed' then 'new' else l.status::text end as status,
        count(r.id)::int as count,
        count(r.id) filter (where r.is_simulated)::int as simulated,
        max(r.created_at) as "latestAt"
      from category c
      left join last l on l.category_id = c.id
      left join report r on r.category_id = c.id
        and r.status not in ('resolved', 'discarded')
        and r.created_at >= now() - make_interval(days => ${ALERT_WINDOW_DAYS})
        and (l.status is distinct from 'closed' or r.created_at > l.created_at)
      group by c.id, l.status
      order by count(r.id) desc, c.weight desc, c.id
    `);
    return rows
      .filter((a) => a.status === 'acknowledged' || a.status === 'in_action' || a.count >= ALERT_THRESHOLD)
      .map((a) => ({ ...a, latestAt: a.latestAt && new Date(a.latestAt).toISOString() }));
  }

  async changeStatus(categoryId: number, to: AlertStatus, userId: string) {
    await this.db.transaction(async (tx) => {
      // One change at a time per category.
      await tx.execute(sql`select pg_advisory_xact_lock(${categoryId})`);
      const alert = (await this.active()).find((a) => a.categoryId === categoryId);
      if (!alert) throw new NotFoundException();
      if (!ALERT_TRANSITIONS[alert.status].includes(to)) throw new ConflictException();
      await tx.insert(alertChanges).values({ categoryId, status: to, userId });
    });
  }
}
