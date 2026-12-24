// Acceptance criteria of HU-15, against a real PostgreSQL and a fake mailer.
import 'reflect-metadata';
import type { CitizenArea } from '@cityinsight/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { DB, type Database } from '../src/db/db.module.js';
import { categories, citizenLinks, citizenSessions, reports } from '../src/db/schema.js';
import { Mailer } from '../src/mail/mailer.js';
import { configureApp } from '../src/setup.js';

const MINE = 'e2e-citizen@example.test';
const OTHER = 'e2e-neighbour@example.test';
const links: { to: string; token: string }[] = [];
let app: NestExpressApplication;
let db: Database;
let categoryId: number;

const http = () => request(app.getHttpServer());
const ask = (email: string) => http().post('/api/public/access/request').send({ email });
const open = (token: string) => http().post('/api/public/access/session').send({ token });
const mine = (cookie: string) => http().get('/api/public/access/reports').set('cookie', cookie);

beforeAll(async () => {
  process.env.COOKIE_SECURE = 'false';
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Mailer)
    .useValue({ accessLink: async (to: string, link: string) => void links.push({ to, token: link.split('#')[1]! }) })
    .compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  db = app.get<Database>(DB);
  const [category] = await db.insert(categories).values({ slug: 'e2e-citizens', weight: 1 }).returning({ id: categories.id });
  categoryId = category!.id;
  const location = { x: -2.935, y: 43.263 };
  await db.insert(reports).values([
    { categoryId, location, description: 'mine', email: MINE },
    { categoryId, location, description: 'theirs', email: OTHER },
  ]);
});

afterAll(async () => {
  await db.delete(reports).where(eq(reports.categoryId, categoryId));
  await db.delete(categories).where(eq(categories.id, categoryId));
  await db.delete(citizenLinks).where(inArray(citizenLinks.email, [MINE, OTHER]));
  await db.delete(citizenSessions).where(inArray(citizenSessions.email, [MINE, OTHER]));
  await app.close();
});

describe('HU-15 my reports', () => {
  test('mails a link only to an address with reports, without saying which it was', async () => {
    await ask('e2e-nobody@example.test').expect(204);
    expect(links).toHaveLength(0);
    await ask(MINE.toUpperCase()).expect(204);
    await ask(MINE).expect(204); // Too soon for a second mail.
    expect(links.map((l) => l.to)).toEqual([MINE]);
  });

  test('the link works once and shows only your own reports', async () => {
    const { token } = links[0]!;
    const res = await open(token).expect(204);
    await open(token).expect(401);
    const cookie = res.headers['set-cookie']![0]!;
    const area = (await mine(cookie).expect(200)).body as CitizenArea;
    expect(area.reports.map((r) => r.description)).toEqual(['mine']);
    // A citizen session is not a staff session.
    await http().get('/api/reports').set('cookie', cookie).expect(401);
    await http().post('/api/public/access/logout').set('cookie', cookie).expect(204);
    await mine(cookie).expect(401);
  });

  test('refuses without a session or with an expired link', async () => {
    await http().get('/api/public/access/reports').expect(401);
    await ask(OTHER).expect(204);
    await db.update(citizenLinks).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(citizenLinks.email, OTHER));
    await open(links.at(-1)!.token).expect(401);
  });
});
