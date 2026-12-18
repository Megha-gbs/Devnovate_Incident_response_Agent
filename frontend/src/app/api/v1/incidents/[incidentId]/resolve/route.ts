import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import type { Incident, Resolution } from '@/types';

export async function POST(
  request: Request,
  { params }: { params: { incidentId: string } },
) {
  try {
    const { incidentId } = params;
    const rawBody = await request.text();
    const proxied = await proxyBackendRequest(`/incidents/${incidentId}/resolve`, {
      method: 'POST',
      body: rawBody,
    });
    if (proxied) return proxied;

    const body = JSON.parse(rawBody);
    const resolution: Resolution = {
      incidentId,
      summary: body.summary,
      resolvedBy: body.resolvedBy || body.resolved_by || 'on-call-sre',
      resolvedAt: new Date().toISOString(),
      rootCause: body.rootCause || body.root_cause,
      resolution: body.resolution || body.remediation,
    };

    const incidents = getStandaloneIncidents();
    const existing = incidents.find((i) => i.id === incidentId);
    if (existing) {
      existing.status = 'resolved';
      existing.resolution = resolution;
      return NextResponse.json(existing);
    }

    const resolvedIncident: Incident = {
      id: incidentId,
      title: 'Active Incident',
      service: 'Core Platform',
      severity: 'P1',
      symptoms: 'Reported symptoms',
      logs: 'Reported logs',
      timestamp: new Date().toISOString(),
      status: 'resolved',
      resolution,
    };

    return NextResponse.json(resolvedIncident);
  } catch {
    return NextResponse.json({ detail: 'Invalid resolution payload.' }, { status: 400 });
  }
}
