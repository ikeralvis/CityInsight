// Staff sessions are signed JWT (ADR 0015). The signature is checked first; the
// session table is still consulted, so logging out or deactivating an account
// takes effect at once.
import { Logger } from '@nestjs/common';
import type { Role } from '@cityinsight/shared';
import { jwtVerify, SignJWT } from 'jose';
import { randomBytes, randomUUID } from 'node:crypto';

const ISSUER = 'cityinsight-api';
const AUDIENCE = 'cityinsight-backoffice';

let key: Uint8Array | undefined;
function secret() {
  if (key) return key;
  const value = process.env.JWT_SECRET;
  if (value && value.length >= 32) return (key = new TextEncoder().encode(value));
  if (value) throw new Error('JWT_SECRET must have at least 32 characters');
  new Logger('Auth').warn('JWT_SECRET is not set: sessions will not survive a restart');
  return (key = randomBytes(32));
}

export const signSession = (userId: string, role: Role, expiresAt: Date) =>
  new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setJti(randomUUID())
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret());

/** False for a forged, altered or expired token. */
export async function isValidSession(token: string) {
  try {
    await jwtVerify(token, secret(), { algorithms: ['HS256'], issuer: ISSUER, audience: AUDIENCE });
    return true;
  } catch {
    return false;
  }
}
