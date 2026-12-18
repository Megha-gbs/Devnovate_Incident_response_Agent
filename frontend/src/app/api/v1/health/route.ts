import { NextResponse } from 'next/server';
import { proxyBackendRequest } from '@/lib/server/backendProxy';

export async function GET() {
  const proxied = await proxyBackendRequest('/health');
  if (proxied) return proxied;

  return NextResponse.json({
    status: 'healthy',
    service: 'opsmind-incident-intelligence',
    version: '1.2.0',
    timestamp: new Date().toISOString(),
  });
}
