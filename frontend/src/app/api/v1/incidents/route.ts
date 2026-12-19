import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import type { Incident, CreateIncidentPayload } from '@/types';

export async function GET(request: Request) {
  const proxied = await proxyBackendRequest('/incidents', {
    search: new URL(request.url).search,
    authorization: request.headers.get('authorization'),
  });
  if (proxied) return proxied;

  return NextResponse.json(getStandaloneIncidents());
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const proxied = await proxyBackendRequest('/incidents', {
      method: 'POST',
      body: rawBody,
      search: new URL(request.url).search,
      authorization: request.headers.get('authorization'),
    });
    if (proxied) return proxied;

    const payload: CreateIncidentPayload = JSON.parse(rawBody);
    if (!payload.title || !payload.service || !payload.severity) {
      return NextResponse.json(
        { detail: 'Missing required incident fields: title, service, and severity are required.' },
        { status: 422 },
      );
    }

    const incidents = getStandaloneIncidents();
    const nextNumber = incidents.length + 25;
    const newIncident: Incident = {
      id: `INC-0${nextNumber}`,
      title: payload.title,
      service: payload.service,
      severity: payload.severity,
      symptoms: payload.symptoms || 'Symptoms recorded by on-call engineer',
      logs: payload.logs || 'No additional log lines attached',
      timestamp: payload.timestamp || new Date().toISOString(),
      status: 'active',
    };

    incidents.unshift(newIncident);

    return NextResponse.json(newIncident, { status: 201 });
  } catch {
    return NextResponse.json(
      { detail: 'Invalid JSON request payload.' },
      { status: 400 },
    );
  }
}
