import { NextResponse } from 'next/server';
import { proxyBackendRequest } from '@/lib/server/backendProxy';

export async function GET(request: Request) {
  const proxied = await proxyBackendRequest('/health', {
    search: new URL(request.url).search,
    authorization: request.headers.get('authorization'),
  });
  if (proxied) return proxied;

  return NextResponse.json(
    {
      success: false,
      status: 'unavailable',
      backend_configured: false,
      error: 'Backend API is not configured.',
      timestamp: new Date().toISOString(),
    },
    { status: 503 },
  );
}
