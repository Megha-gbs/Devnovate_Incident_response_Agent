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
  const trimmed = raw.replace(/\/+$/, '');
  if (trimmed.endsWith('/api/v1')) return trimmed;
  if (trimmed.endsWith('/api')) return `${trimmed}/v1`;
  return `${trimmed}/api/v1`;
}

export async function proxyBackendRequest(
  path: string,
  options?: { method?: string; body?: string },
): Promise<NextResponse | null> {
  const baseUrl = getBackendApiBaseUrl();
  if (!baseUrl) return null;

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const targetUrl = `${baseUrl}${normalizedPath}`;

  try {
    const res = await fetch(targetUrl, {
      method: options?.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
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
      { detail: `Failed to reach configured BACKEND_API_URL (${baseUrl}): ${message}` },
      { status: 502 },
    );
  }
}
