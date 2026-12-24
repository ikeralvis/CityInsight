import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PUBLISHABLE_STATUSES,
  REPORT_TRANSITIONS,
  type Category,
  type CreatedReport,
  type CreateReport,
  type CreateWorkerReport,
  type PublicAction,
  type PublicationInput,
  type ReportDetail,
  type ReportFilters,
  type ReportStatus,
  type ReportSummary,
} from '@cityinsight/shared';
import { and, asc, desc, eq, inArray, isNotNull, notInArray, sql, type SQL } from 'drizzle-orm';
import { effectivePriority, isSimilar, similarCount } from '../priority/priority.js';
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
    const [published] = await this.db
      .select({ zone: reports.publicZone, note: reports.publicNote, publishedAt: reports.publishedAt })
      .from(reports)
      .where(eq(reports.id, id));
    const { zone, note, publishedAt } = published!;
    const similarReports = report.priority
      ? await this.db
          .select({ id: reports.id, description: reports.description, status: reports.status, createdAt: reports.createdAt })
          .from(reports)
          .where(sql`${reports.id} in (select other.id from report other, report where report.id = ${id} and ${isSimilar('other')})`)
          .orderBy(desc(reports.createdAt))
      : [];
    return {
      ...report,
      similarReports: similarReports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      history: history.map((h) => ({ ...h, at: h.at.toISOString() })),
      publication: zone && note && publishedAt ? { zone, note, publishedAt: publishedAt.toISOString() } : null,
    };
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

  async setPriority(id: string, value: number | null): Promise<ReportDetail> {
    const updated = await this.db
      .update(reports)
      .set({ manualPriority: value })
      .where(and(eq(reports.id, id), notInArray(reports.status, ['resolved', 'discarded'])))
      .returning({ id: reports.id });
    const report = await this.detail(id);
    if (updated.length === 0) throw new ConflictException();
    return report;
  }

  async publish(id: string, { zone, note }: PublicationInput, userId: string): Promise<ReportDetail> {
    const updated = await this.db
      .update(reports)
      .set({ publicZone: zone, publicNote: note, publishedAt: new Date(), publishedBy: userId })
      .where(and(eq(reports.id, id), inArray(reports.status, [...PUBLISHABLE_STATUSES])))
      .returning({ id: reports.id });
    const report = await this.detail(id);
    if (updated.length === 0) throw new ConflictException();
    return report;
  }

  async unpublish(id: string): Promise<ReportDetail> {
    await this.db.update(reports).set({ publicZone: null, publicNote: null, publishedAt: null, publishedBy: null }).where(eq(reports.id, id));
    return this.detail(id);
  }

  /** The columns are listed one by one: nothing else about a report is public (ADR 0012). */
  async publicActions(): Promise<PublicAction[]> {
    const rows = await this.db
      .select({
        categorySlug: categories.slug,
        status: reports.status,
        zone: reports.publicZone,
        note: reports.publicNote,
        publishedAt: reports.publishedAt,
        isSimulated: reports.isSimulated,
      })
      .from(reports)
      .innerJoin(categories, eq(categories.id, reports.categoryId))
      .where(and(isNotNull(reports.publishedAt), inArray(reports.status, [...PUBLISHABLE_STATUSES])))
      .orderBy(desc(reports.publishedAt))
      .limit(100);
    return rows.map((r) => ({ ...r, zone: r.zone!, note: r.note!, publishedAt: r.publishedAt!.toISOString() }));
  }

  /** Newest first. Capped until the list is paginated. */
  list({ categoryId, status, from, to, sort }: ReportFilters): Promise<ReportSummary[]> {
    return this.query(
      and(
        categoryId ? eq(reports.categoryId, categoryId) : undefined,
        status ? eq(reports.status, status) : undefined,
        from ? sql`${reports.createdAt} >= ${from}::date::timestamp at time zone 'Europe/Madrid'` : undefined,
        to ? sql`${reports.createdAt} < (${to}::date + 1)::timestamp at time zone 'Europe/Madrid'` : undefined,
      ),
      sort,
    );
  }

  private async query(where: SQL | undefined, sort: ReportFilters['sort'] = 'date'): Promise<ReportSummary[]> {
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
        priority: effectivePriority,
        weight: categories.weight,
        similar: similarCount,
        manualPriority: reports.manualPriority,
      })
      .from(reports)
      .innerJoin(categories, eq(categories.id, reports.categoryId))
      .where(where)
      // Sorted in the database, so the limit never drops the most urgent ones.
      .orderBy(...(sort === 'priority' ? [sql`${effectivePriority} desc nulls last`] : []), desc(reports.createdAt))
      .limit(500);

    return rows.map(({ location, createdAt, photoKey, authorId, priority, weight, similar, manualPriority, ...row }) => ({
      ...row,
      priority: priority === null ? null : { value: priority, weight, similar, manual: manualPriority !== null },
      hasPhoto: photoKey !== null,
      fromWorker: authorId !== null,
      createdAt: createdAt.toISOString(),
      location: { lat: location.y, lng: location.x },
    }));
  }
}
