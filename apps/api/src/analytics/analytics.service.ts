import { Inject, Injectable } from '@nestjs/common';
import { CELL_LAT, CELL_LNG, STALLED_LIMIT, type Analytics, type AnalyticsFilters, type PeriodTotals, type ReportStatus } from '@cityinsight/shared';
import { sql, type SQL } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module.js';

/**
 * Figures for staff (HU-19 to HU-23), computed on each request. Periods and weeks
 * roll back from now, so every week is complete and comparisons are fair.
 */
@Injectable()
export class AnalyticsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  private async rows<T extends Record<string, unknown>>(query: SQL): Promise<T[]> {
    return (await this.db.execute<T>(query)).rows as T[];
  }

  async summary({ weeks, categoryId }: AnalyticsFilters): Promise<Analytics> {
    const days = weeks * 7;
    const inCategory = categoryId ? sql`and r.category_id = ${categoryId}` : sql``;
    /** Days ago, as a window: (from, to]. */
    const within = (column: SQL, from: number, to: number) =>
      sql`${column} > now() - make_interval(days => ${from}) and ${column} <= now() - make_interval(days => ${to})`;

    const totals = async (from: number, to: number): Promise<PeriodTotals> => {
      const [row] = await this.rows<PeriodTotals & Record<string, unknown>>(sql`
        with resolved as (
          select extract(epoch from c.created_at - r.created_at) / 86400 as days
          from status_change c join report r on r.id = c.report_id
          where c.to_status = 'resolved' and ${within(sql`c.created_at`, from, to)} ${inCategory}
        ), reviewed as (
          select extract(epoch from c.created_at - r.created_at) / 86400 as days
          from status_change c join report r on r.id = c.report_id
          where c.from_status = 'received' and ${within(sql`c.created_at`, from, to)} ${inCategory}
        )
        select
          (select count(*)::int from report r where ${within(sql`r.created_at`, from, to)} ${inCategory}) as received,
          (select count(*)::int from resolved) as resolved,
          (select percentile_cont(0.5) within group (order by days) from reviewed) as "daysToReview",
          (select percentile_cont(0.5) within group (order by days) from resolved) as "daysToResolve"
      `);
      return row!;
    };

    const bucket = (column: SQL) => sql`floor(extract(epoch from now() - ${column}) / 604800)::int`;
    const [current, previous, weekly, byCategory, byStatus, stalled, cells, simulated] = await Promise.all([
      totals(days, 0),
      totals(days * 2, days),
      this.rows<{ start: string | Date; received: number; resolved: number }>(sql`
        select now() - make_interval(days => (w + 1) * 7) as start,
          (select count(*)::int from report r where ${bucket(sql`r.created_at`)} = w ${inCategory}) as received,
          (select count(*)::int from status_change c join report r on r.id = c.report_id
            where c.to_status = 'resolved' and ${bucket(sql`c.created_at`)} = w ${inCategory}) as resolved
        from generate_series(0, ${weeks - 1}) as w
        order by w desc
      `),
      this.rows<{ categorySlug: string; count: number; previous: number }>(sql`
        select c.slug as "categorySlug",
          count(r.id) filter (where ${within(sql`r.created_at`, days, 0)})::int as count,
          count(r.id) filter (where ${within(sql`r.created_at`, days * 2, days)})::int as previous
        from category c join report r on r.category_id = c.id
        where true ${inCategory}
        group by c.id
        having count(r.id) filter (where ${within(sql`r.created_at`, days, 0)}) > 0
        order by 2 desc, 1
      `),
      this.rows<{ status: ReportStatus; count: number }>(sql`
        select r.status, count(*)::int as count from report r
        where ${within(sql`r.created_at`, days, 0)} ${inCategory}
        group by r.status order by r.status
      `),
      this.rows<{ id: string; description: string; categorySlug: string; status: ReportStatus; idleDays: number }>(sql`
        select r.id, r.description, c.slug as "categorySlug", r.status,
          floor(extract(epoch from now() - coalesce(max(s.created_at), r.created_at)) / 86400)::int as "idleDays"
        from report r join category c on c.id = r.category_id
        left join status_change s on s.report_id = r.id
        where r.status not in ('resolved', 'discarded') ${inCategory}
        group by r.id, c.slug
        order by coalesce(max(s.created_at), r.created_at)
        limit ${STALLED_LIMIT}
      `),
      this.rows<{ lat: number; lng: number; count: number }>(sql`
        select (floor(ST_Y(r.location) / ${CELL_LAT}::float8) + 0.5) * ${CELL_LAT}::float8 as lat,
          (floor(ST_X(r.location) / ${CELL_LNG}::float8) + 0.5) * ${CELL_LNG}::float8 as lng,
          count(*)::int as count
        from report r
        where r.status <> 'discarded' and ${within(sql`r.created_at`, days, 0)} ${inCategory}
        group by 1, 2 order by 3 desc
      `),
      this.rows<{ count: number }>(sql`
        select count(*)::int as count from report r
        where r.is_simulated and ${within(sql`r.created_at`, days, 0)} ${inCategory}
      `),
    ]);

    return {
      current,
      previous,
      weekly: weekly.map((w) => ({ ...w, start: new Date(w.start).toISOString() })),
      byCategory,
      byStatus,
      stalled,
      cells,
      simulated: simulated[0]!.count,
    };
  }

  /** The period's reports without free text or contact data, to work on them elsewhere. */
  async csv({ weeks, categoryId }: AnalyticsFilters): Promise<string> {
    const rows = await this.rows<Record<string, unknown>>(sql`
      select r.id as referencia,
        to_char(r.created_at at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI') as recibido,
        c.slug as categoria, r.status as estado,
        to_char((select max(s.created_at) from status_change s where s.report_id = r.id and s.to_status = 'resolved')
          at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI') as resuelto,
        ST_Y(r.location) as latitud, ST_X(r.location) as longitud,
        case when r.is_simulated then 'si' else 'no' end as simulado
      from report r join category c on c.id = r.category_id
      where r.created_at > now() - make_interval(days => ${weeks * 7})
        ${categoryId ? sql`and r.category_id = ${categoryId}` : sql``}
      order by r.created_at
    `);
    const columns = ['referencia', 'recibido', 'categoria', 'estado', 'resuelto', 'latitud', 'longitud', 'simulado'];
    // Every value comes from the system (no free text), so none can be read as a formula.
    return [columns.join(';'), ...rows.map((row) => columns.map((c) => row[c] ?? '').join(';'))].join('\r\n') + '\r\n';
  }
}
