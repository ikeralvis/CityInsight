// Acceptance criteria of HU-09 and HU-10, against a real PostgreSQL.
import 'reflect-metadata';
import type { ReportDetail, ReportSummary } from '@cityinsight/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { DB, type Database } from '../src/db/db.module.js';
import { categories, reports, users } from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

const EMAIL = 'e2e-priority@example.test';
const PASSWORD = 'test-only-password';
const DAY = 24 * 60 * 60 * 1000;
let app: NestExpressApplication;
let db: Database;
let cookie: string;
let categoryId: number;
let first: string;

const http = () => request(app.getHttpServer());
const list = async () =>
  (await http().get(`/api/reports?categoryId=${categoryId}&sort=priority`).set('cookie', cookie).expect(200)).body as ReportSummary[];
const detail = async (id: string) => (await http().get(`/api/reports/${id}`).set('cookie', cookie).expect(200)).body as ReportDetail;
const setPriority = (id: string, value: unknown) => http().post(`/api/reports/${id}/priority`).set('cookie', cookie).send({ value });

/** `north` in thousandths of a degree of latitude: about 111 m each. */
async function add(description: string, north = 0, daysAgo = 0) {
  const [row] = await db
    .insert(reports)
    .values({ categoryId, description, location: { x: -2.935, y: 43.3 + north / 1000 }, createdAt: new Date(Date.now() - daysAgo * DAY) })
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
  const [category] = await db.insert(categories).values({ slug: 'e2e-priority', weight: 2 }).returning({ id: categories.id });
  categoryId = category!.id;
  first = await add('near a');
  await add('near b', 0.5);
  await add('near c', 1);
  await add('too far', 5);
  await add('too old', 0, 31);
});

afterAll(async () => {
  await db.delete(reports).where(eq(reports.categoryId, categoryId));
  await db.delete(categories).where(eq(categories.id, categoryId));
  await db.delete(users).where(eq(users.email, EMAIL));
  await app.close();
});

describe('HU-09 priority', () => {
  test('is the weight times the similar reports, highest first', async () => {
    const rows = await list();
    const byName = Object.fromEntries(rows.map((r) => [r.description, r.priority?.value]));
    // "too old" counts itself and the three recent ones next to it.
    expect(byName).toEqual({ 'near a': 6, 'near b': 6, 'near c': 6, 'too far': 2, 'too old': 8 });
    expect(rows[0]!.description).toBe('too old');
    expect(rows.at(-1)!.description).toBe('too far');
  });

  test('says which reports counted', async () => {
    const report = await detail(first);
    expect(report.priority).toEqual({ value: 6, weight: 2, similar: 3, manual: false });
    expect(report.similarReports.map((r) => r.description).sort()).toEqual(['near b', 'near c']);
  });
});

describe('HU-10 manual priority', () => {
  test('wins over the rule until removed', async () => {
    const res = await setPriority(first, 50).expect(200);
    expect((res.body as ReportDetail).priority).toMatchObject({ value: 50, manual: true });
    await add('near d');
    expect((await detail(first)).priority).toMatchObject({ value: 50, similar: 4 });
    await setPriority(first, null).expect(200);
    expect((await detail(first)).priority).toEqual({ value: 8, weight: 2, similar: 4, manual: false });
  });

  test('rejects bad values, closed reports and strangers', async () => {
    await setPriority(first, 0).expect(400);
    await http().post(`/api/reports/${first}/priority`).send({ value: 5 }).expect(401);
    await db.update(reports).set({ status: 'resolved' }).where(eq(reports.id, first));
    expect((await detail(first)).priority).toBeNull();
    await setPriority(first, 5).expect(409);
  });
});
