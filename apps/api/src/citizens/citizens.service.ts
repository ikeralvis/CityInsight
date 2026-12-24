import { Inject, Injectable } from '@nestjs/common';
import type { CitizenArea } from '@cityinsight/shared';
import { and, asc, desc, eq, gt, inArray, lte } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { DB, type Database } from '../db/db.module.js';
import { categories, citizenLinks, citizenSessions, reports, statusChanges } from '../db/schema.js';
import { Mailer } from '../mail/mailer.js';

export const LINK_MINUTES = 30;
export const CITIZEN_SESSION_HOURS = 24;
const RESEND_AFTER_MS = 60_000;

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

/**
 * A citizen has no account to create: the email left on a report is the identity,
 * and a one-use link sent to it proves ownership (ADR 0013). Kept apart from staff
 * sessions, so it can never open a staff route.
 */
@Injectable()
export class CitizensService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly mailer: Mailer,
  ) {}

  /** Says nothing about whether the email is known. */
  async requestLink(email: string) {
    const now = Date.now();
    await this.db.delete(citizenLinks).where(lte(citizenLinks.expiresAt, new Date(now)));

    // Only to addresses that have a report, so the form cannot be used to mail strangers.
    const [known] = await this.db.select({ id: reports.id }).from(reports).where(eq(reports.email, email)).limit(1);
    if (!known) return;
    const [pending] = await this.db.select().from(citizenLinks).where(eq(citizenLinks.email, email));
    if (pending && pending.createdAt.getTime() > now - RESEND_AFTER_MS) return;

    const token = newToken();
    const values = { tokenHash: sha256(token), createdAt: new Date(now), expiresAt: new Date(now + LINK_MINUTES * 60_000) };
    await this.db.insert(citizenLinks).values({ email, ...values }).onConflictDoUpdate({ target: citizenLinks.email, set: values });
    // In the fragment, so the token never reaches a server log.
    const link = `${process.env.PUBLIC_URL ?? 'http://localhost:3000'}/mis-avisos/entrar#${token}`;
    void this.mailer.accessLink(email, link, LINK_MINUTES);
  }

  /** Exchanges a link for a session. The link works once. */
  async open(linkToken: string): Promise<string | null> {
    const [used] = await this.db
      .delete(citizenLinks)
      .where(and(eq(citizenLinks.tokenHash, sha256(linkToken)), gt(citizenLinks.expiresAt, new Date())))
      .returning({ email: citizenLinks.email });
    if (!used) return null;
    await this.db.delete(citizenSessions).where(lte(citizenSessions.expiresAt, new Date()));
    const token = newToken();
    await this.db.insert(citizenSessions).values({
      tokenHash: sha256(token),
      email: used.email,
      expiresAt: new Date(Date.now() + CITIZEN_SESSION_HOURS * 60 * 60 * 1000),
    });
    return token;
  }

  async findEmail(token: string): Promise<string | undefined> {
    const [session] = await this.db
      .select({ email: citizenSessions.email })
      .from(citizenSessions)
      .where(and(eq(citizenSessions.tokenHash, sha256(token)), gt(citizenSessions.expiresAt, new Date())));
    return session?.email;
  }

  async close(token: string) {
    await this.db.delete(citizenSessions).where(eq(citizenSessions.tokenHash, sha256(token)));
  }

  /** The owner's view: their own text, the dates of each change, never who made it. */
  async area(email: string): Promise<CitizenArea> {
    const rows = await this.db
      .select({
        id: reports.id,
        categorySlug: categories.slug,
        status: reports.status,
        description: reports.description,
        createdAt: reports.createdAt,
        note: reports.publicNote,
      })
      .from(reports)
      .innerJoin(categories, eq(categories.id, reports.categoryId))
      .where(eq(reports.email, email))
      .orderBy(desc(reports.createdAt));
    const changes = rows.length
      ? await this.db
          .select({ reportId: statusChanges.reportId, status: statusChanges.toStatus, at: statusChanges.createdAt })
          .from(statusChanges)
          .where(inArray(statusChanges.reportId, rows.map((r) => r.id)))
          .orderBy(asc(statusChanges.id))
      : [];
    return {
      email,
      reports: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        history: changes.filter((c) => c.reportId === r.id).map((c) => ({ status: c.status, at: c.at.toISOString() })),
      })),
    };
  }
}
