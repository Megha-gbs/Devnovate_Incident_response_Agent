import { NextResponse } from 'next/server';

type RouteContext = { params: { path: string[] } };

async function proxy(request: Request, { params }: RouteContext): Promise<Response> {
  const configuredUrl = process.env.BACKEND_API_URL?.trim();
  if (!configuredUrl) {
    return NextResponse.json(
      { success: false, data: null, error: 'Backend API is not configured on this deployment.' },
      { status: 503 },
    );
  }

  const backendRoot = configuredUrl
    .replace(/\/+$/, '')
    .replace(/\/api(?:\/v1)?$/i, '');
  const resourcePath = params.path.map((segment) => encodeURIComponent(segment)).join('/');
  const upstreamUrl = `${backendRoot}/api/${resourcePath}${new URL(request.url).search}`;
  const headers = new Headers();
  const accept = request.headers.get('accept');
  const contentType = request.headers.get('content-type');
  const incomingAuth = request.headers.get('authorization');
  if (accept) headers.set('accept', accept);
  if (contentType) headers.set('content-type', contentType);

  const operatorKey = process.env.OPERATOR_API_KEY?.trim();
  if (operatorKey) {
    headers.set('authorization', `Bearer ${operatorKey}`);
  } else if (incomingAuth) {
    headers.set('authorization', incomingAuth);
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual',
    });
    const responseHeaders = new Headers();
    for (const name of ['content-type', 'cache-control', 'retry-after']) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    responseHeaders.set('Cache-Control', 'no-store');
    if (upstream.headers.get('content-type')?.includes('text/event-stream')) {
      responseHeaders.set('X-Accel-Buffering', 'no');
    }
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: 'Unable to reach the incident API.' },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
