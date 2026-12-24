import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { Category, CreatedReport, CreateReport } from '@cityinsight/shared';
import { asc, eq } from 'drizzle-orm';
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
}
