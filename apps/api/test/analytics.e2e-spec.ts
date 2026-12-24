// Acceptance criteria of HU-19 to HU-23, against a real PostgreSQL.
import 'reflect-metadata';
import type { Analytics } from '@cityinsight/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { DB, type Database } from '../src/db/db.module.js';
import { categories, reports, statusChanges, users } from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

const EMAIL = 'e2e-analytics@example.test';
const PASSWORD = 'test-only-password';
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY);
let app: NestExpressApplication;
let db: Database;
let cookie: string;
let categoryId: number;

const http = () => request(app.getHttpServer());
const get = (query = '') => http().get(`/api/analytics?categoryId=${categoryId}&weeks=4${query}`).set('cookie', cookie);

async function add(description: string, daysAgo: number, extra: Partial<typeof reports.$inferInsert> = {}) {
  const [row] = await db
    .insert(reports)
    .values({ categoryId, description, location: { x: -2.935, y: 43.263 }, createdAt: ago(daysAgo), ...extra })
    .returning({ id: reports.id });
  return row!.id;
}

beforeAll(async () => {
  process.env.COOKIE_SECURE = 'false';
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  db = app.get<Database>(DB);
  await app.get(AuthService).saveUser(EMAIL, 'manager', PASSWORD);
  const res = await http().post('/api/auth/login').send({ email: EMAIL, password: PASSWORD }).expect(200);
  cookie = res.headers['set-cookie']![0]!;
  const [category] = await db.insert(categories).values({ slug: 'e2e-analytics', weight: 1 }).returning({ id: categories.id });
  categoryId = category!.id;
  const done = await add('=secret text', 10, { status: 'resolved', email: 'vecino@example.test' });
  await db.insert(statusChanges).values([
    { reportId: done, fromStatus: 'received', toStatus: 'in_review', createdAt: ago(8) },
    { reportId: done, fromStatus: 'accepted', toStatus: 'resolved', createdAt: ago(4) },
  ]);
  await add('waiting', 20);
  await add('previous period', 40);
});

afterAll(async () => {
  await db.delete(reports).where(eq(reports.categoryId, categoryId));
  await db.delete(categories).where(eq(categories.id, categoryId));
  await db.delete(users).where(eq(users.email, EMAIL));
  await app.close();
});

describe('analytics', () => {
  test('compares the period with the one before and times the work', async () => {
    const data = (await get().expect(200)).body as Analytics;
    expect(data.current).toMatchObject({ received: 2, resolved: 1 });
    expect(data.current.daysToReview).toBeCloseTo(2, 1);
    expect(data.current.daysToResolve).toBeCloseTo(6, 1);
    expect(data.previous).toEqual({ received: 1, resolved: 0, daysToReview: null, daysToResolve: null });
    expect(data.weekly).toHaveLength(4);
    expect(data.weekly.reduce((sum, w) => sum + w.received, 0)).toBe(2);
    expect(data.byCategory).toEqual([{ categorySlug: 'e2e-analytics', count: 2, previous: 1 }]);
    expect(data.stalled.map((r) => [r.description, r.idleDays])).toEqual([['previous period', 40], ['waiting', 20]]);
    expect(data.cells).toEqual([expect.objectContaining({ count: 2 })]);
  });

  test('exports the period without free text or contact data', async () => {
    const res = await http().get(`/api/analytics/export?categoryId=${categoryId}&weeks=4`).set('cookie', cookie).expect(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text.trim().split('\r\n')).toHaveLength(3);
    expect(res.text).not.toMatch(/secret|waiting|vecino/);
  });

  test('is private and validates the period', async () => {
    await http().get('/api/analytics').expect(401);
    await get('&weeks=1000').expect(400);
  });
});
