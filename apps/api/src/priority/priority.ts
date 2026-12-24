import { SIMILAR_METERS, SIMILAR_DAYS } from '@cityinsight/shared';
import { sql, type SQL } from 'drizzle-orm';

/**
 * Priority = category weight × similar reports (RF-08), computed on each query.
 * The report itself always counts; the others must be recent, close, of the same
 * category and not discarded. `report` and `category` are the outer tables.
 */
export const isSimilar = (other: string) =>
  sql.raw(`${other}.category_id = report.category_id
    and ${other}.id <> report.id
    and ${other}.status <> 'discarded'
    and ${other}.created_at >= now() - make_interval(days => ${SIMILAR_DAYS})
    and ST_DWithin(${other}.location::geography, report.location::geography, ${SIMILAR_METERS})`);

export const similarCount: SQL<number> = sql<number>`(1 + (select count(*) from report other where ${isSimilar('other')}))::int`;

/** Manual value if set (HU-10), else the rule. Null once the report is closed. */
export const effectivePriority: SQL<number | null> = sql<number | null>`
  case when report.status in ('resolved', 'discarded') then null
  else coalesce(report.manual_priority, category.weight * ${similarCount}) end`;
