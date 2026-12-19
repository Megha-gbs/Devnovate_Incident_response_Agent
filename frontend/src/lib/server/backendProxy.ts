import { NextResponse } from 'next/server';
import { mockIncidents, mockInvestigation } from '@/lib/mock';
import type { Incident, Investigation } from '@/types';

const globalForStore = globalThis as unknown as {
  __opsmindStandaloneIncidents?: Incident[];
};

export function getStandaloneIncidents(): Incident[] {
  if (!globalForStore.__opsmindStandaloneIncidents) {
    globalForStore.__opsmindStandaloneIncidents = mockIncidents.map((inc) =>
      inc.id === mockInvestigation.incidentId
        ? { ...inc, investigation: structuredClone(mockInvestigation) as Investigation }
        : { ...inc },
    );
  }
  return globalForStore.__opsmindStandaloneIncidents;
}

export function getBackendApiBaseUrl(): string | null {
  const raw = process.env.BACKEND_API_URL?.trim();
  if (!raw) return null;
  const backendRoot = raw
    .replace(/\/+$/, '')
    .replace(/\/api(?:\/v1)?$/i, '');
  return `${backendRoot}/api`;
}

export async function proxyBackendRequest(
  path: string,
  options?: { method?: string; body?: string; search?: string; authorization?: string | null },
): Promise<NextResponse | null> {
  const baseUrl = getBackendApiBaseUrl();
  if (!baseUrl) {
    if (process.env.NEXT_PUBLIC_USE_MOCK_API === 'true') {
      return null;
    }
    return NextResponse.json(
      { success: false, data: null, error: 'Backend API is not configured on this deployment.' },
      { status: 503 },
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const targetUrl = `${baseUrl}${normalizedPath}${options?.search ?? ''}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const operatorKey = process.env.OPERATOR_API_KEY?.trim();
  if (operatorKey) {
    headers.Authorization = `Bearer ${operatorKey}`;
  } else if (options?.authorization) {
    headers.Authorization = options.authorization;
  }

  try {
    const res = await fetch(targetUrl, {
      method: options?.method ?? 'GET',
      headers,
      body: options?.body,
      cache: 'no-store',
    });

    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { detail: text };
      }
    }

    return NextResponse.json(parsed ?? {}, { status: res.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Backend connection failed';
    return NextResponse.json(
      { success: false, data: null, detail: `Failed to reach configured BACKEND_API_URL (${baseUrl}): ${message}` },
      { status: 502 },
    );
  }
}
