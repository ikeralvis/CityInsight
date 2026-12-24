import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { accessRequestSchema, accessTokenSchema, CITIZEN_COOKIE } from '@cityinsight/shared';
import type { Request, Response } from 'express';
import { Public } from '../auth/access.js';
import { readCookie } from '../auth/cookie.js';
import { CITIZEN_SESSION_HOURS, CitizensService } from './citizens.service.js';

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.COOKIE_SECURE !== 'false',
  path: '/',
});

/** Public to the staff guard: these routes check the citizen cookie themselves. */
@Public()
@Controller('api/public/access')
export class CitizensController {
  constructor(private readonly citizens: CitizensService) {}

  @Post('request')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000 } })
  async request(@Body() body: unknown) {
    const input = accessRequestSchema.safeParse(body);
    if (!input.success) throw new BadRequestException();
    await this.citizens.requestLink(input.data.email);
  }

  @Post('session')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 15 * 60 * 1000 } })
  async open(@Body() body: unknown, @Res({ passthrough: true }) response: Response) {
    const input = accessTokenSchema.safeParse(body);
    const token = input.success ? await this.citizens.open(input.data.token) : null;
    if (!token) throw new UnauthorizedException();
    response.cookie(CITIZEN_COOKIE, token, { ...cookieOptions(), maxAge: CITIZEN_SESSION_HOURS * 60 * 60 * 1000 });
  }

  @Get('reports')
  async reports(@Req() request: Request) {
    const token = readCookie(request, CITIZEN_COOKIE);
    const email = token ? await this.citizens.findEmail(token) : undefined;
    if (!email) throw new UnauthorizedException();
    return this.citizens.area(email);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const token = readCookie(request, CITIZEN_COOKIE);
    if (token) await this.citizens.close(token);
    response.clearCookie(CITIZEN_COOKIE, cookieOptions());
  }
}
