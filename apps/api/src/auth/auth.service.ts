import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Role, SessionUser } from '@cityinsight/shared';
import { hash, verify } from '@node-rs/argon2';
import { and, eq, gt, lte, sql } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { DB, type Database } from '../db/db.module.js';
import { passwordTokens, sessions, users } from '../db/schema.js';
import { isValidSession, signSession } from './jwt.js';

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const SESSION_HOURS = 8;
export const INVITE_HOURS = 48;

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/** Verified against when the email is unknown, so both cases take the same time. */
const dummyHash = hash(randomBytes(32).toString('hex'));

@Injectable()
export class AuthService {
  // Security events. Account ids only: no emails or passwords in the logs.
  private readonly logger = new Logger('Security');

  constructor(@Inject(DB) private readonly db: Database) {}

  /** Returns null for any failure: the caller must not reveal which one it was. */
  async login(email: string, password: string): Promise<{ user: SessionUser; token: string } | null> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    const matches = await verify(user?.passwordHash ?? (await dummyHash), password);
    if (!user || !user.active || (user.lockedUntil && user.lockedUntil > new Date())) {
      this.logger.warn(`Sign-in refused: ${user ? `account ${user.id} is inactive or locked` : 'unknown account'}`);
      return null;
    }

    if (!matches) {
      const attempts = sql`${users.failedAttempts} + 1`;
      // Single statement, so parallel guesses cannot skip the counter.
      await this.db
        .update(users)
        .set({
          failedAttempts: sql`case when ${attempts} >= ${MAX_FAILED_ATTEMPTS} then 0 else ${attempts} end`,
          lockedUntil: sql`case when ${attempts} >= ${MAX_FAILED_ATTEMPTS} then now() + make_interval(mins => ${LOCK_MINUTES}) else ${users.lockedUntil} end`,
        })
        .where(eq(users.id, user.id));
      this.logger.warn(`Sign-in refused: wrong password for account ${user.id}`);
      return null;
    }

    await this.db.update(users).set({ failedAttempts: 0, lockedUntil: null }).where(eq(users.id, user.id));
    await this.db.delete(sessions).where(lte(sessions.expiresAt, new Date()));
    const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
    const token = await signSession(user.id, user.role, expiresAt);
    await this.db.insert(sessions).values({ tokenHash: sha256(token), userId: user.id, expiresAt });
    this.logger.log(`Sign-in: account ${user.id}`);
    return { user: { id: user.id, email: user.email, role: user.role }, token };
  }

  async findUser(token: string): Promise<SessionUser | undefined> {
    if (!(await isValidSession(token))) return undefined;
    const [row] = await this.db
      .select({ id: users.id, email: users.email, role: users.role })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date()), eq(users.active, true)));
    return row;
  }

  async logout(token: string) {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  }

  /** Returns a one-use token with which the owner of the account chooses a password. */
  async createPasswordToken(userId: string) {
    const token = randomBytes(32).toString('base64url');
    await this.db.delete(passwordTokens).where(eq(passwordTokens.userId, userId));
    await this.db.insert(passwordTokens).values({
      tokenHash: sha256(token),
      userId,
      expiresAt: new Date(Date.now() + INVITE_HOURS * 60 * 60 * 1000),
    });
    return token;
  }

  async setPassword(token: string, password: string) {
    // Deleting first makes the token single-use even under parallel requests.
    const [used] = await this.db
      .delete(passwordTokens)
      .where(and(eq(passwordTokens.tokenHash, sha256(token)), gt(passwordTokens.expiresAt, new Date())))
      .returning({ userId: passwordTokens.userId });
    if (!used) return false;
    await this.db
      .update(users)
      .set({ passwordHash: await hash(password), failedAttempts: 0, lockedUntil: null })
      .where(eq(users.id, used.userId));
    await this.db.delete(sessions).where(eq(sessions.userId, used.userId));
    return true;
  }

  /** Creates the account, or resets its password and unlocks it. */
  async saveUser(email: string, role: Role, password: string) {
    const values = { passwordHash: await hash(password), role, active: true, failedAttempts: 0, lockedUntil: null };
    await this.db
      .insert(users)
      .values({ email: email.toLowerCase(), ...values })
      .onConflictDoUpdate({ target: users.email, set: values });
  }
}
