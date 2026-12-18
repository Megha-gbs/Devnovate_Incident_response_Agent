import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import { mockInvestigation } from '@/lib/mock';

export async function POST(
  request: Request,
  { params }: { params: { incidentId: string } },
) {
  const { incidentId } = params;
  const rawBody = await request.text();
  const proxied = await proxyBackendRequest(`/incidents/${incidentId}/analyze`, {
    method: 'POST',
    body: rawBody || undefined,
  });
  if (proxied) return proxied;

  const investigation = {
    ...structuredClone(mockInvestigation),
    id: `INV-${incidentId}-${Date.now().toString().slice(-4)}`,
    incidentId,
    createdAt: new Date().toISOString(),
  };

  const found = getStandaloneIncidents().find((i) => i.id === incidentId);
  if (found) {
    found.investigation = investigation;
  }

  return NextResponse.json(investigation);
}
