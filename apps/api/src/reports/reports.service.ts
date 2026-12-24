import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  REPORT_TRANSITIONS,
  type Category,
  type CreatedReport,
  type CreateReport,
  type CreateWorkerReport,
  type ReportDetail,
  type ReportFilters,
  type ReportStatus,
  type ReportSummary,
} from '@cityinsight/shared';
import { and, asc, desc, eq, sql, type SQL } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module.js';
import { categories, reports, statusChanges, users } from '../db/schema.js';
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

  async detail(id: string): Promise<ReportDetail> {
    const [report] = await this.query(eq(reports.id, id));
    if (!report) throw new NotFoundException();
    const history = await this.db
      .select({ from: statusChanges.fromStatus, to: statusChanges.toStatus, at: statusChanges.createdAt, by: users.email })
      .from(statusChanges)
      .leftJoin(users, eq(users.id, statusChanges.userId))
      .where(eq(statusChanges.reportId, id))
      .orderBy(asc(statusChanges.id));
    return { ...report, history: history.map((h) => ({ ...h, at: h.at.toISOString() })) };
  }

  /** Records who and when (HU-11) and tells the citizen, if they left an email (HU-03). */
  async changeStatus(id: string, to: ReportStatus, userId: string): Promise<ReportDetail> {
    const email = await this.db.transaction(async (tx) => {
      // Locked, so two managers cannot both move it from the same state.
      const [report] = await tx.select({ status: reports.status, email: reports.email }).from(reports).where(eq(reports.id, id)).for('update');
      if (!report) throw new NotFoundException();
      if (!REPORT_TRANSITIONS[report.status].includes(to)) throw new ConflictException();
      await tx.update(reports).set({ status: to }).where(eq(reports.id, id));
      await tx.insert(statusChanges).values({ reportId: id, fromStatus: report.status, toStatus: to, userId });
      return report.email;
    });
    if (email) void this.mailer.statusChanged(email, id, to);
    return this.detail(id);
  }

  /** Newest first. Capped until the list is paginated. */
  list({ categoryId, status, from, to }: ReportFilters): Promise<ReportSummary[]> {
    return this.query(
      and(
        categoryId ? eq(reports.categoryId, categoryId) : undefined,
        status ? eq(reports.status, status) : undefined,
        from ? sql`${reports.createdAt} >= ${from}::date::timestamp at time zone 'Europe/Madrid'` : undefined,
        to ? sql`${reports.createdAt} < (${to}::date + 1)::timestamp at time zone 'Europe/Madrid'` : undefined,
      ),
    );
  }

  private async query(where: SQL | undefined): Promise<ReportSummary[]> {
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
      .where(where)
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
