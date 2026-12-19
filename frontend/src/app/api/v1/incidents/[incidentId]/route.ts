import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import { mockInvestigation } from '@/lib/mock';

export async function GET(
  request: Request,
  { params }: { params: { incidentId: string } },
) {
  const { incidentId } = params;
  const proxied = await proxyBackendRequest(`/incidents/${encodeURIComponent(incidentId)}`, {
    search: new URL(request.url).search,
    authorization: request.headers.get('authorization'),
  });
  if (proxied) return proxied;

  const found = getStandaloneIncidents().find((i) => i.id === incidentId);
  if (!found) {
    return NextResponse.json(
      { detail: `Incident with ID ${incidentId} was not found.` },
      { status: 404 },
    );
  }

  const withInvestigation =
    found.investigation || found.id !== mockInvestigation.incidentId
      ? found
      : { ...found, investigation: mockInvestigation };

  return NextResponse.json(withInvestigation);
}

async function forwardIncidentMutation(
  request: Request,
  { params }: { params: { incidentId: string } },
) {
  const { incidentId } = params;
  const rawBody = await request.text();
  const proxied = await proxyBackendRequest(`/incidents/${encodeURIComponent(incidentId)}`, {
    method: request.method,
    body: rawBody || undefined,
    search: new URL(request.url).search,
    authorization: request.headers.get('authorization'),
  });
  if (proxied) return proxied;

  return NextResponse.json(
    { success: false, data: null, error: 'Incident mutations require a configured backend.' },
    { status: 503 },
  );
}

export const PATCH = forwardIncidentMutation;
export const PUT = forwardIncidentMutation;
export const DELETE = forwardIncidentMutation;
