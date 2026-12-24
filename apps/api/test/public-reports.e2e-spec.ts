// Acceptance criteria of HU-01, against a real PostgreSQL (docker compose up db).
import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { DB, type Database } from '../src/db/db.module.js';
import { reports } from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

const LIMIT = 3;
let app: NestExpressApplication;
let db: Database;
const createdIds: string[] = [];

const valid = { categoryId: 1, description: 'Farola fundida', location: { lat: 43.263, lng: -2.935 } };

/** Each test uses its own client IP so the rate limit does not leak between them. */
const send = (body: object, ip: string) =>
  request(app.getHttpServer()).post('/api/public/reports').set('x-forwarded-for', ip).send(body);

beforeAll(async () => {
  process.env.REPORT_RATE_LIMIT = String(LIMIT);
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  db = app.get<Database>(DB);
});

afterAll(async () => {
  for (const id of createdIds) await db.delete(reports).where(eq(reports.id, id));
  await app.close();
});

test('lists the categories', async () => {
  const res = await request(app.getHttpServer()).get('/api/public/categories').expect(200);
  expect(res.body).toHaveLength(9);
});

test('saves a valid report as received, with its location', async () => {
  const res = await send(valid, '10.0.0.1').expect(201);
  createdIds.push(res.body.id);
  const [saved] = await db.select().from(reports).where(eq(reports.id, res.body.id));
  expect(saved).toMatchObject({ status: 'received', location: { x: -2.935, y: 43.263 } });
  const stored = await db.execute(sql`select ST_SRID(location) as srid from report where id = ${res.body.id}`);
  expect(stored.rows[0]).toEqual({ srid: 4326 });
});

test.each(['categoryId', 'description', 'location'])('rejects a report without %s and names it', async (field) => {
  const res = await send({ ...valid, [field]: undefined }, `10.0.1.${field.length}`).expect(400);
  expect(res.body.fields).toEqual([field]);
});

test('rejects an unknown category', async () => {
  await send({ ...valid, categoryId: 9999 }, '10.0.0.2').expect(400);
});

test('rejects reports over the rate limit', async () => {
  for (let i = 0; i < LIMIT; i++) {
    const res = await send(valid, '10.0.0.3').expect(201);
    createdIds.push(res.body.id);
  }
  await send(valid, '10.0.0.3').expect(429);
});
