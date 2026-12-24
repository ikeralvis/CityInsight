// Acceptance criteria of HU-02 to HU-05, against a real PostgreSQL.
import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq, inArray, like } from 'drizzle-orm';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { DB, type Database } from '../src/db/db.module.js';
import { reports, users } from '../src/db/schema.js';
import { Mailer } from '../src/mail/mailer.js';
import { configureApp } from '../src/setup.js';

let app: NestExpressApplication;
let db: Database;
let photosDir: string;
const created: string[] = [];
const sent: { kind: string; to: string; link?: string }[] = [];
const fakeMailer = {
  reportReceived: async (to: string) => (sent.push({ kind: 'received', to }), true),
  invite: async (to: string, link: string) => (sent.push({ kind: 'invite', to, link }), true),
};

const PASSWORD = 'test-only-password';
const email = (name: string) => `e2e-st-${name}@example.test`;
const http = () => request(app.getHttpServer());
const sessionOf = async (name: string, password = PASSWORD) =>
  (await http().post('/api/auth/login').send({ email: email(name), password }).expect(200)).headers['set-cookie']![0]!;

const report = { categoryId: 1, description: 'e2e', location: { lat: 43.263, lng: -2.935 } };
let ip = 0;
const publicPost = () => http().post('/api/public/reports').set('x-forwarded-for', `10.9.0.${++ip}`);
const stored = async (id: string) => (await db.select().from(reports).where(eq(reports.id, id)))[0]!;

const jpegWithExif = () =>
  sharp({ create: { width: 40, height: 20, channels: 3, background: 'red' } })
    .withExif({ IFD0: { Copyright: 'secret-location' } })
    .jpeg()
    .toBuffer();

beforeAll(async () => {
  photosDir = await mkdtemp(join(tmpdir(), 'ci-photos-'));
  process.env.PHOTOS_DIR = photosDir;
  process.env.COOKIE_SECURE = 'false';
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Mailer)
    .useValue(fakeMailer)
    .compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  db = app.get<Database>(DB);
  const auth = app.get(AuthService);
  for (const role of ['admin', 'manager', 'worker'] as const) await auth.saveUser(email(role), role, PASSWORD);
});

afterAll(async () => {
  if (created.length) await db.delete(reports).where(inArray(reports.id, created));
  await db.delete(users).where(like(users.email, 'e2e-st-%@example.test'));
  await app.close();
  await rm(photosDir, { recursive: true, force: true });
});

describe('HU-02 photo', () => {
  test('saves the image without metadata, visible to managers only', async () => {
    const res = await publicPost().field('data', JSON.stringify(report)).attach('photo', await jpegWithExif(), 'a.jpg').expect(201);
    created.push(res.body.id);

    await http().get(`/api/reports/${res.body.id}/photo`).expect(401);
    await http().get(`/api/reports/${res.body.id}/photo`).set('cookie', await sessionOf('worker')).expect(403);
    const photo = await http().get(`/api/reports/${res.body.id}/photo`).set('cookie', await sessionOf('manager')).expect(200);
    expect(photo.headers['content-type']).toBe('image/jpeg');
    expect((await sharp(photo.body).metadata()).exif).toBeUndefined();
  });

  test('rejects a file that is not an image', async () => {
    const res = await publicPost().field('data', JSON.stringify(report)).attach('photo', Buffer.from('<svg/>'), 'a.jpg').expect(400);
    expect(res.body.fields).toEqual(['photo']);
  });

  test('rejects a file over the size limit', async () => {
    const big = Buffer.alloc(5 * 1024 * 1024 + 1);
    await publicPost().field('data', JSON.stringify(report)).attach('photo', big, 'a.jpg').expect(413);
  });
});

describe('HU-03 email', () => {
  test('confirms by mail when an email is given, and only then', async () => {
    sent.length = 0;
    const without = await publicPost().send(report).expect(201);
    const withEmail = await publicPost().send({ ...report, email: email('citizen') }).expect(201);
    created.push(without.body.id, withEmail.body.id);
    expect(sent).toEqual([{ kind: 'received', to: email('citizen') }]);
  });

  test('rejects a malformed email', async () => {
    const res = await publicPost().send({ ...report, email: 'nope' }).expect(400);
    expect(res.body.fields).toEqual(['email']);
  });
});

describe('HU-04 worker report', () => {
  const extra = { observedUrgency: 'high', actionTaken: 'Zona señalizada' };

  test('stores the extra fields and the author', async () => {
    const res = await http().post('/api/reports').set('cookie', await sessionOf('worker')).send({ ...report, ...extra }).expect(201);
    created.push(res.body.id);
    expect(await stored(res.body.id)).toMatchObject(extra);
    expect((await stored(res.body.id)).authorId).not.toBeNull();
  });

  test('cannot be sent without a session, and the public form ignores those fields', async () => {
    await http().post('/api/reports').send({ ...report, ...extra }).expect(401);
    const res = await publicPost().send({ ...report, ...extra }).expect(201);
    created.push(res.body.id);
    expect(await stored(res.body.id)).toMatchObject({ observedUrgency: null, actionTaken: null, authorId: null });
  });
});

describe('HU-05 accounts', () => {
  test('only the admin manages accounts', async () => {
    await http().get('/api/users').set('cookie', await sessionOf('manager')).expect(403);
  });

  test('invites, lets the person set a password once, and deactivates', async () => {
    const admin = await sessionOf('admin');
    sent.length = 0;
    const invited = await http().post('/api/users').set('cookie', admin).send({ email: email('new'), role: 'worker' }).expect(201);
    await http().post('/api/users').set('cookie', admin).send({ email: email('new'), role: 'worker' }).expect(409);

    const token = sent[0]!.link!.split('#')[1]!;
    await http().post('/api/auth/set-password').send({ token, password: 'short' }).expect(400);
    await http().post('/api/auth/set-password').send({ token, password: PASSWORD }).expect(204);
    await http().post('/api/auth/set-password').send({ token, password: PASSWORD }).expect(400);
    const cookie = await sessionOf('new');

    await http().post(`/api/users/${invited.body.id}/deactivate`).set('cookie', admin).expect(204);
    await http().get('/api/auth/me').set('cookie', cookie).expect(401);
    await http().post('/api/auth/login').send({ email: email('new'), password: PASSWORD }).expect(401);
  });
});
