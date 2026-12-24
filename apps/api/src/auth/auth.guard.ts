import { CanActivate, type ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@cityinsight/shared';
import { type AuthedRequest, IS_PUBLIC, ROLES } from './access.js';
import { AuthService } from './auth.service.js';
import { readSessionToken } from './cookie.js';

/** Applied to every route: deny by default. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token = readSessionToken(request);
    request.user = token ? await this.auth.findUser(token) : undefined;
    if (!request.user) throw new UnauthorizedException();

    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, targets);
    if (!roles?.includes(request.user.role)) throw new ForbiddenException();
    return true;
  }
}
