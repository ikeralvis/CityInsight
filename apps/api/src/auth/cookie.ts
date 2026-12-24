import type { Request } from 'express';

export const SESSION_COOKIE = 'cityinsight_session';

export function readSessionToken(request: Request): string | undefined {
  const pair = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return pair?.slice(SESSION_COOKIE.length + 1);
}
