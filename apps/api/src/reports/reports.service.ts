import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Category, CreatedReport, CreateReport, CreateWorkerReport, ReportFilters, ReportSummary } from '@cityinsight/shared';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module.js';
import { categories, reports } from '../db/schema.js';
import { Mailer } from '../mail/mailer.js';
import { PhotoStorage } from '../photos/photo-storage.js';

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly photos: PhotoStorage,
    private readonly mailer: Mailer,
  ) {}

  listCategories(): Promise<Category[]> {
    return this.db
      .select({ id: categories.id, slug: categories.slug })
      .from(categories)
      .orderBy(asc(categories.id));
  }

  async create(input: CreateReport, photo?: Buffer): Promise<CreatedReport> {
    const category = await this.findCategory(input.categoryId);
    const id = await this.insert(input, photo, { email: input.email });
    // Not awaited: the report is saved even if the mail server is slow or down.
    if (input.email) void this.mailer.reportReceived(input.email, id, category.slug);
    return { id, status: 'received' };
  }

  async createByStaff(input: CreateWorkerReport, authorId: string, photo?: Buffer): Promise<CreatedReport> {
    await this.findCategory(input.categoryId);
    const { observedUrgency, actionTaken } = input;
    const id = await this.insert(input, photo, { authorId, observedUrgency, actionTaken: actionTaken || null });
    return { id, status: 'received' };
  }

  async readPhoto(reportId: string) {
    const [report] = await this.db.select({ key: reports.photoKey }).from(reports).where(eq(reports.id, reportId));
    if (!report?.key) throw new NotFoundException();
    return this.photos.read(report.key);
  }

  private async findCategory(id: number) {
    const [category] = await this.db.select({ slug: categories.slug }).from(categories).where(eq(categories.id, id));
    if (!category) throw new BadRequestException({ fields: ['categoryId'] });
    return category;
  }

  private async insert(
    input: Pick<CreateReport, 'categoryId' | 'description' | 'location'>,
    photo: Buffer | undefined,
    extra: Partial<typeof reports.$inferInsert>,
  ) {
    const photoKey = photo ? await this.photos.save(photo) : null;
    const [report] = await this.db
      .insert(reports)
      .values({
        ...extra,
        photoKey,
        categoryId: input.categoryId,
        description: input.description,
        location: { x: input.location.lng, y: input.location.lat },
      })
      .returning({ id: reports.id });
    return report!.id;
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
        photoKey: reports.photoKey,
        authorId: reports.authorId,
        observedUrgency: reports.observedUrgency,
        actionTaken: reports.actionTaken,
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

    return rows.map(({ location, createdAt, photoKey, authorId, ...row }) => ({
      ...row,
      hasPhoto: photoKey !== null,
      fromWorker: authorId !== null,
      createdAt: createdAt.toISOString(),
      location: { lat: location.y, lng: location.x },
    }));
  }
}
