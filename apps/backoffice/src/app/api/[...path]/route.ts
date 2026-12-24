import type { NextRequest } from 'next/server';

// Same-origin proxy to the API, carrying the session cookie both ways.
async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (path.some((segment) => !/^[a-z0-9-]+$/i.test(segment))) return new Response(null, { status: 404 });

  const headers = new Headers();
  for (const name of ['content-type', 'cookie']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Same caveat as the public web: a deployment needs a reverse proxy that overwrites this.
  const clientIp = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  if (clientIp) headers.set('x-forwarded-for', clientIp);

  const url = `${process.env.API_URL ?? 'http://localhost:3001'}/api/${path.join('/')}${request.nextUrl.search}`;
  const response = await fetch(url, {
    method: request.method,
    headers,
    body: request.method === 'GET' ? undefined : (await request.text()) || undefined,
    cache: 'no-store',
  });

  const forwarded = new Headers();
  const contentType = response.headers.get('content-type');
  if (contentType) forwarded.set('content-type', contentType);
  for (const cookie of response.headers.getSetCookie()) forwarded.append('set-cookie', cookie);
  return new Response(response.body, { status: response.status, headers: forwarded });
}

export { forward as GET, forward as POST };
