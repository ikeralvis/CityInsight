import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { loginSchema, setPasswordSchema, type SessionUser } from '@cityinsight/shared';
import type { Request, Response } from 'express';
import { CurrentUser, Public, Roles } from './access.js';
import { AuthService, SESSION_HOURS } from './auth.service.js';
import { readSessionToken, SESSION_COOKIE } from './cookie.js';

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  // Secure everywhere except local HTTP, which opts out explicitly.
  secure: process.env.COOKIE_SECURE !== 'false',
  path: '/',
});

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @Public()
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 15 * 60 * 1000 } })
  async login(@Body() body: unknown, @Res({ passthrough: true }) response: Response): Promise<SessionUser> {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    const session = await this.auth.login(parsed.data.email, parsed.data.password);
    if (!session) throw new UnauthorizedException();
    response.cookie(SESSION_COOKIE, session.token, { ...cookieOptions(), maxAge: SESSION_HOURS * 60 * 60 * 1000 });
    return session.user;
  }

  @Post('set-password')
  @Public()
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 15 * 60 * 1000 } })
  async setPassword(@Body() body: unknown) {
    const parsed = setPasswordSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ fields: ['password'] });
    const done = await this.auth.setPassword(parsed.data.token, parsed.data.password);
    if (!done) throw new BadRequestException({ fields: ['token'] });
  }

  @Post('logout')
  @Roles('worker', 'manager', 'admin')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(readSessionToken(request)!);
    response.clearCookie(SESSION_COOKIE, cookieOptions());
  }

  @Get('me')
  @Roles('worker', 'manager', 'admin')
  me(@CurrentUser() user: SessionUser) {
    return user;
  }
}
