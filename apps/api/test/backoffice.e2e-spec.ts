// Acceptance criteria of HU-06 and HU-08, against a real PostgreSQL.
import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq, inArray, like } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AuthService, MAX_FAILED_ATTEMPTS } from '../src/auth/auth.service.js';
import { DB, type Database } from '../src/db/db.module.js';
import { reports, users } from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

let app: NestExpressApplication;
let db: Database;
let reportIds: string[] = [];
const PASSWORD = 'test-only-password';
const email = (name: string) => `e2e-${name}@example.test`;

const http = () => request(app.getHttpServer());
const login = (name: string, password = PASSWORD) => http().post('/api/auth/login').send({ email: email(name), password });
const sessionOf = async (name: string) => (await login(name).expect(200)).headers['set-cookie']![0]!;

beforeAll(async () => {
  process.env.COOKIE_SECURE = 'false';
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  db = app.get<Database>(DB);
  const auth = app.get(AuthService);
  await auth.saveUser(email('manager'), 'manager', PASSWORD);
  await auth.saveUser(email('worker'), 'worker', PASSWORD);
  await auth.saveUser(email('locked'), 'manager', PASSWORD);
  // Old dates, so the date filters see only these rows.
  const base = { description: 'e2e', location: { x: -2.935, y: 43.263 } };
  const rows = await db
    .insert(reports)
    .values([
      { ...base, categoryId: 1, createdAt: new Date('2001-03-10T12:00:00Z') },
      { ...base, categoryId: 2, createdAt: new Date('2001-03-10T12:00:00Z'), isSimulated: true },
      { ...base, categoryId: 1, createdAt: new Date('2001-03-20T12:00:00Z'), status: 'resolved' },
    ])
    .returning({ id: reports.id });
  reportIds = rows.map((r) => r.id);
});

afterAll(async () => {
  await db.delete(reports).where(inArray(reports.id, reportIds));
  await db.delete(users).where(like(users.email, 'e2e-%@example.test'));
  await app.close();
});

describe('HU-06 sessions', () => {
  test('logs in with a HttpOnly cookie and logs out', async () => {
    const res = await login('manager').expect(200);
    expect(res.body).toMatchObject({ role: 'manager' });
    const cookie = res.headers['set-cookie']![0]!;
    expect(cookie).toContain('HttpOnly');
    await http().get('/api/auth/me').set('cookie', cookie).expect(200);
    await http().post('/api/auth/logout').set('cookie', cookie).expect(204);
    await http().get('/api/auth/me').set('cookie', cookie).expect(401);
  });

  test('answers the same for a wrong password and an unknown email', async () => {
    const wrong = await login('manager', 'nope').expect(401);
    const unknown = await login('nobody').expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  test('locks the account after repeated failures', async () => {
    for (let i = 0; i < MAX_FAILED_ATTEMPTS; i++) await login('locked', 'nope').expect(401);
    await login('locked').expect(401);
  });

  test('a deactivated account loses its session', async () => {
    const cookie = await sessionOf('worker');
    await db.update(users).set({ active: false }).where(eq(users.email, email('worker')));
    await http().get('/api/auth/me').set('cookie', cookie).expect(401);
    await db.update(users).set({ active: true }).where(eq(users.email, email('worker')));
  });

  test('denies the reports without session or without permission', async () => {
    await http().get('/api/reports').expect(401);
    await http().get('/api/reports').set('cookie', await sessionOf('worker')).expect(403);
  });
});

describe('HU-08 list and filters', () => {
  const list = async (query: string) => {
    const res = await http().get(`/api/reports?${query}`).set('cookie', await sessionOf('manager')).expect(200);
    return res.body as { id: string; isSimulated: boolean }[];
  };
  const ids = async (query: string) => (await list(query)).map((r) => r.id).sort();

  test('applies every filter at once', async () => {
    expect(await ids('from=2001-03-10&to=2001-03-20')).toEqual([...reportIds].sort());
    expect(await ids('from=2001-03-10&to=2001-03-10&categoryId=1')).toEqual([reportIds[0]]);
    expect(await ids('from=2001-03-01&to=2001-03-31&categoryId=1&status=resolved')).toEqual([reportIds[2]]);
  });

  test('marks simulated reports', async () => {
    const [simulated] = await list('from=2001-03-10&to=2001-03-10&categoryId=2');
    expect(simulated).toMatchObject({ id: reportIds[1], isSimulated: true });
  });

  test('rejects an invalid filter', async () => {
    await http().get('/api/reports?status=nope').set('cookie', await sessionOf('manager')).expect(400);
  });
});
