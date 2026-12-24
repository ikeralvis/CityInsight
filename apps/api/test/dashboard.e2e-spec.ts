// Acceptance criteria of HU-13 and HU-14, against a real PostgreSQL and a fake open data source.
import 'reflect-metadata';
import type { DashboardSummary, Dataset, TrafficReading } from '@cityinsight/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq, inArray, like } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { DOWNLOAD } from '../src/datasets/datasets.service.js';
import { parseNoise } from '../src/datasets/sources.js';
import { DB, type Database } from '../src/db/db.module.js';
import { categories, datasets, reports, users } from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

const EMAIL = 'e2e-dashboard@example.test';
const PASSWORD = 'test-only-password';
let app: NestExpressApplication;
let db: Database;
let cookie: string;
let categoryId: number;
let sourceDown = false;
const added: string[] = [];
let storedTraffic: (typeof datasets.$inferSelect)[] = [];

const traffic = {
  features: [{
    geometry: { type: 'Polygon', coordinates: [[[-2.93, 43.26], [-2.92, 43.26], [-2.93, 43.26]]] },
    properties: { CodigoSeccion: '1', Ocupacion: '12', Intensidad: '300', Velocidad: '30', FechaHora: '2026-01-01 10:00:00.0' },
  }],
};

const http = () => request(app.getHttpServer());

beforeAll(async () => {
  process.env.COOKIE_SECURE = 'false';
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(DOWNLOAD)
    .useValue(async () => {
      if (sourceDown) throw new Error('down');
      return traffic;
    })
    .compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  db = app.get<Database>(DB);
  await app.get(AuthService).saveUser(EMAIL, 'manager', PASSWORD);
  const res = await http().post('/api/auth/login').send({ email: EMAIL, password: PASSWORD }).expect(200);
  cookie = res.headers['set-cookie']![0]!;
  // A category of its own, so local data does not change the counts.
  const [category] = await db.insert(categories).values({ slug: 'e2e-alerts', weight: 1 }).returning({ id: categories.id });
  categoryId = category!.id;
  // The import test overwrites the stored copy: keep the developer's one to restore it.
  storedTraffic = await db.select().from(datasets).where(eq(datasets.key, 'traffic'));
});

afterAll(async () => {
  await db.delete(reports).where(inArray(reports.id, added));
  await db.delete(categories).where(eq(categories.id, categoryId));
  await db.delete(datasets).where(eq(datasets.key, 'traffic'));
  if (storedTraffic.length) await db.insert(datasets).values(storedTraffic);
  await db.delete(users).where(like(users.email, EMAIL));
  await app.close();
});

async function add(extra: Partial<typeof reports.$inferInsert> = {}) {
  const [row] = await db
    .insert(reports)
    .values({ categoryId, description: 'e2e', location: { x: -2.935, y: 43.263 }, ...extra })
    .returning({ id: reports.id });
  added.push(row!.id);
}

const alert = async () => {
  const res = await http().get('/api/dashboard').set('cookie', cookie).expect(200);
  return (res.body as DashboardSummary).alerts.find((a) => a.categoryId === categoryId);
};

describe('HU-13 alerts', () => {
  test('needs three open reports of the last 30 days', async () => {
    await add();
    await add({ isSimulated: true });
    await add({ status: 'resolved' });
    await add({ status: 'discarded' });
    await add({ createdAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) });
    expect(await alert()).toBeUndefined();
    await add();
    expect(await alert()).toMatchObject({ count: 3, simulated: 1 });
  });

  test('is private', async () => {
    await http().get('/api/dashboard').expect(401);
    await http().get('/api/datasets/traffic').expect(401);
  });
});

describe('HU-14 open data', () => {
  const importTraffic = () => http().post('/api/datasets/traffic/import').set('cookie', cookie).expect(200);

  test('replaces the copy and keeps it when the source fails', async () => {
    const first = (await importTraffic()).body as Dataset<TrafficReading>;
    expect(first.features).toHaveLength(1);
    expect(first.features[0]!.properties).toMatchObject({ occupancy: 12, vehiclesPerHour: 300 });
    expect(first.licence).toContain('CC BY');
    expect(((await importTraffic()).body as Dataset).features).toHaveLength(1);
    sourceDown = true;
    expect(((await importTraffic()).body as Dataset).features).toHaveLength(1);
  });

  test('averages the last hour of each sound meter', () => {
    const point = { type: 'Point' as const, coordinates: [-2.9, 43.2] as [number, number] };
    const reading = (decibelios: string, hour: string) => ({ nombre_dispositivo: 'A', decibelios, fecha_medicion: `2026-01-01 ${hour}:00.000` });
    const [meter] = parseNoise(
      { features: [{ geometry: point, properties: { name: 'A', address: 'CALLE   UNO ' } }] },
      [reading('90', '08:00'), reading('50', '10:00'), reading('60', '10:30')],
    );
    expect(meter!.properties).toMatchObject({ decibels: 55, address: 'CALLE UNO', measuredAt: '2026-01-01 10:30' });
  });
});
