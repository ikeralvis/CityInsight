import type { Request } from 'express';

export const SESSION_COOKIE = 'cityinsight_session';

export function readCookie(request: Request, name: string): string | undefined {
  const pair = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return pair?.slice(name.length + 1);
}

export const readSessionToken = (request: Request) => readCookie(request, SESSION_COOKIE);
