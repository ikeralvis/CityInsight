import { setPasswordSchema } from '@cityinsight/shared';
import sharp from 'sharp';
import { PhotoStorage } from '../src/photos/photo-storage.js';
// Staff sessions are JWT signed by the API (ADR 0015).
import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { decodeJwt, SignJWT } from 'jose';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { DB, type Database } from '../src/db/db.module.js';
import { users } from '../src/db/schema.js';
import { configureApp } from '../src/setup.js';

const EMAIL = 'e2e-security@example.test';
const PASSWORD = 'test-only-password';
let app: NestExpressApplication;
let db: Database;
let cookie: string;
let token: string;

const http = () => request(app.getHttpServer());
const me = (value: string) => http().get('/api/auth/me').set('cookie', `cityinsight_session=${value}`);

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
  token = cookie.split(';')[0]!.split('=')[1]!;
});

afterAll(async () => {
  await db.delete(users).where(eq(users.email, EMAIL));
  await app.close();
});

it('issues a JWT with an expiry, in a cookie scripts cannot read', async () => {
  const claims = decodeJwt(token);
  expect(claims).toMatchObject({ iss: 'cityinsight-api', aud: 'cityinsight-backoffice', role: 'manager' });
  expect(claims.exp! - claims.iat!).toBeLessThanOrEqual(8 * 60 * 60);
  expect(cookie).toContain('HttpOnly');
  expect(cookie).toContain('SameSite=Lax');
  await me(token).expect(200);
});

it('rejects altered, unsigned and foreign tokens', async () => {
  const [header, payload, signature] = token.split('.');
  const asAdmin = Buffer.from(JSON.stringify({ ...decodeJwt(token), role: 'admin' })).toString('base64url');
  const unsigned = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${payload}.`;
  const foreign = await new SignJWT(decodeJwt(token)).setProtectedHeader({ alg: 'HS256' }).sign(new TextEncoder().encode('another-secret-of-32-characters!!'));
  for (const forged of [`${header}.${asAdmin}.${signature}`, unsigned, foreign, 'not-a-token']) await me(forged).expect(401);
});

it('stops accepting a valid token after signing out', async () => {
  await http().post('/api/auth/logout').set('cookie', cookie).expect(204);
  await me(token).expect(401);
});

it('sends protective headers', async () => {
  const res = await http().get('/api/public/categories').expect(200);
  expect(res.headers['x-content-type-options']).toBe('nosniff');
  expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(res.headers['x-powered-by']).toBeUndefined();
});

describe('contraseñas y cargas', () => {
  it.each(['corta123', 'password123456', 'aaaaaaaaaaaaaa', 'Bilbao2026!!!!'])('rechaza %s', (password) => {
    expect(setPasswordSchema.safeParse({ token: 'x', password }).success).toBe(false);
  });

  it.each(['cuatro gatos verdes', 'test-only-password'])('admite %s', (password) => {
    expect(setPasswordSchema.safeParse({ token: 'x', password }).success).toBe(true);
  });

  it('rechaza una imagen pequeña en bytes y enorme en píxeles', async () => {
    const bomb = await sharp({ create: { width: 8000, height: 8000, channels: 3, background: '#000' } }).png().toBuffer();
    expect(bomb.length).toBeLessThan(1024 * 1024);
    await expect(new PhotoStorage().save(bomb)).rejects.toThrow();
  });
});
