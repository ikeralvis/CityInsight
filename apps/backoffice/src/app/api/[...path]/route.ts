import type { NextRequest } from 'next/server';

// Same-origin proxy to the API, carrying the session cookie both ways.
async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (path.some((segment) => !/^[a-z0-9-]+$/i.test(segment))) return new Response(null, { status: 404 });

  // SameSite=Lax still lets another port or subdomain of the same site post with
  // the session cookie. Browsers say where a request comes from: only ours may write.
  const from = request.headers.get('sec-fetch-site');
  if (request.method !== 'GET' && from && from !== 'same-origin') return new Response(null, { status: 403 });

  // A 5 MB photo plus the fields; the API enforces the exact limit.
  if (Number(request.headers.get('content-length') ?? 0) > 6 * 1024 * 1024) return new Response(null, { status: 413 });

  const headers = new Headers();
  for (const name of ['content-type', 'cookie']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Same caveat as the public web: a deployment needs a reverse proxy that overwrites this.
  const clientIp = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  if (clientIp) headers.set('x-forwarded-for', clientIp);
  // Set only in the cloud, where Cloudflare sits in front and gives the visitor's address.
  const secret = process.env.PROXY_SECRET;
  if (secret) {
    headers.set('x-proxy-secret', secret);
    headers.set('x-client-ip', request.headers.get('cf-connecting-ip') ?? clientIp ?? '');
  }

  const url = `${process.env.API_URL ?? 'http://localhost:3001'}/api/${path.join('/')}${request.nextUrl.search}`;
  const response = await fetch(url, {
    method: request.method,
    headers,
    body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
    cache: 'no-store',
  });

  const forwarded = new Headers();
  for (const name of ['content-type', 'cache-control', 'x-content-type-options']) {
    const value = response.headers.get(name);
    if (value) forwarded.set(name, value);
  }
  for (const cookie of response.headers.getSetCookie()) forwarded.append('set-cookie', cookie);
  return new Response(response.body, { status: response.status, headers: forwarded });
}

export { forward as GET, forward as POST };
