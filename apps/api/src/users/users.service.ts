import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateUser, UserSummary } from '@cityinsight/shared';
import { and, asc, eq, ne } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { AuthService, INVITE_HOURS } from '../auth/auth.service.js';
import { DB, type Database } from '../db/db.module.js';
import { sessions, users } from '../db/schema.js';
import { Mailer } from '../mail/mailer.js';

const summary = { id: users.id, email: users.email, role: users.role, active: users.active };

@Injectable()
export class UsersService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly auth: AuthService,
    private readonly mailer: Mailer,
  ) {}

  list(): Promise<UserSummary[]> {
    return this.db.select(summary).from(users).orderBy(asc(users.email));
  }

  /** New account, or one that was deactivated. Either way the owner sets the password by mail. */
  async invite({ email, role }: CreateUser) {
    const [existing] = await this.db.select(summary).from(users).where(eq(users.email, email));
    if (existing && (existing.active || existing.role === 'admin')) throw new ConflictException();

    // A random password nobody knows, until the link is used.
    await this.auth.saveUser(email, role, randomBytes(32).toString('base64url'));
    const [user] = await this.db.select(summary).from(users).where(eq(users.email, email));
    const token = await this.auth.createPasswordToken(user!.id);
    // In the fragment, so the token does not reach server logs.
    const link = `${process.env.BACKOFFICE_URL ?? 'http://localhost:3002'}/set-password#${token}`;
    const mailed = await this.mailer.invite(email, link, INVITE_HOURS);
    return { ...user!, mailed };
  }

  /** Admin accounts are only managed from the command line. */
  async deactivate(id: string) {
    const [user] = await this.db
      .update(users)
      .set({ active: false })
      .where(and(eq(users.id, id), ne(users.role, 'admin')))
      .returning({ id: users.id });
    if (!user) throw new NotFoundException();
    await this.db.delete(sessions).where(eq(sessions.userId, id));
  }
}
