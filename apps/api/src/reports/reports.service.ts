import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { Category, CreatedReport, CreateReport, ReportFilters, ReportSummary } from '@cityinsight/shared';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module.js';
import { categories, reports } from '../db/schema.js';

@Injectable()
export class ReportsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  listCategories(): Promise<Category[]> {
    return this.db
      .select({ id: categories.id, slug: categories.slug })
      .from(categories)
      .orderBy(asc(categories.id));
  }

  async create(input: CreateReport): Promise<CreatedReport> {
    const [category] = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, input.categoryId));
    if (!category) throw new BadRequestException({ fields: ['categoryId'] });

    const [report] = await this.db
      .insert(reports)
      .values({
        categoryId: input.categoryId,
        description: input.description,
        location: { x: input.location.lng, y: input.location.lat },
      })
      .returning({ id: reports.id });

    return { id: report!.id, status: 'received' };
  }

  /** Newest first. Capped until the list is paginated. */
  async list({ categoryId, status, from, to }: ReportFilters): Promise<ReportSummary[]> {
    const rows = await this.db
      .select({
        id: reports.id,
        createdAt: reports.createdAt,
        categorySlug: categories.slug,
        description: reports.description,
        status: reports.status,
        location: reports.location,
        isSimulated: reports.isSimulated,
      })
      .from(reports)
      .innerJoin(categories, eq(categories.id, reports.categoryId))
      .where(
        and(
          categoryId ? eq(reports.categoryId, categoryId) : undefined,
          status ? eq(reports.status, status) : undefined,
          from ? sql`${reports.createdAt} >= ${from}::date::timestamp at time zone 'Europe/Madrid'` : undefined,
          to ? sql`${reports.createdAt} < (${to}::date + 1)::timestamp at time zone 'Europe/Madrid'` : undefined,
        ),
      )
      .orderBy(desc(reports.createdAt))
      .limit(500);

    return rows.map(({ location, createdAt, ...row }) => ({
      ...row,
      createdAt: createdAt.toISOString(),
      location: { lat: location.y, lng: location.x },
    }));
  }
}
