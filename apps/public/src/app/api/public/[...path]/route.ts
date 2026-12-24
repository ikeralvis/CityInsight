import { CITIZEN_COOKIE } from '@cityinsight/shared';
import type { NextRequest } from 'next/server';

// Forwards ONLY /api/public/* to the API, so internal routes are unreachable from here.
// Read at runtime (not build time), so the same image works anywhere.
async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (path.some((segment) => !/^[a-z0-9-]+$/i.test(segment))) return new Response(null, { status: 404 });

  // A 5 MB photo plus the fields; the API enforces the exact limit.
  if (Number(request.headers.get('content-length') ?? 0) > 6 * 1024 * 1024) return new Response(null, { status: 413 });

  const headers = new Headers({ 'content-type': request.headers.get('content-type') ?? 'application/json' });
  // Next sets this from the socket when absent. A production deployment needs a
  // reverse proxy that overwrites it, otherwise clients can spoof their IP.
  const clientIp = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  if (clientIp) headers.set('x-forwarded-for', clientIp);
  // Set only in the cloud, where Cloudflare sits in front and gives the visitor's address.
  const secret = process.env.PROXY_SECRET;
  if (secret) {
    headers.set('x-proxy-secret', secret);
    headers.set('x-client-ip', request.headers.get('cf-connecting-ip') ?? clientIp ?? '');
  }

  // Only the citizen cookie: cookies are shared across ports and hosts, so a
  // staff session could otherwise travel through the public web.
  const session = request.cookies.get(CITIZEN_COOKIE)?.value;
  if (session) headers.set('cookie', `${CITIZEN_COOKIE}=${session}`);

  const response = await fetch(`${process.env.API_URL ?? 'http://localhost:3001'}/api/public/${path.join('/')}`, {
    method: request.method,
    headers,
    body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
    cache: 'no-store',
  });
  const reply = new Headers({ 'content-type': response.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' });
  for (const cookie of response.headers.getSetCookie()) reply.append('set-cookie', cookie);
  return new Response(response.body, { status: response.status, headers: reply });
}

export { forward as GET, forward as POST };
