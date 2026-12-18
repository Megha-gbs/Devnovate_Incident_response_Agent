import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import { mockInvestigation } from '@/lib/mock';

export async function GET(
  _request: Request,
  { params }: { params: { incidentId: string } },
) {
  const { incidentId } = params;
  const proxied = await proxyBackendRequest(`/incidents/${incidentId}`);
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
