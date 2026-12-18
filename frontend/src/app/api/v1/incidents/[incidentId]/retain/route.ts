import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import type { Knowledge_Entry } from '@/types';

export async function POST(
  request: Request,
  { params }: { params: { incidentId: string } },
) {
  try {
    const { incidentId } = params;
    const rawBody = await request.text();
    const proxied = await proxyBackendRequest(`/incidents/${incidentId}/retain`, {
      method: 'POST',
      body: rawBody,
    });
    if (proxied) return proxied;

    const body = JSON.parse(rawBody);
    const knowledgeEntry: Knowledge_Entry = {
      incidentId,
      insight: body.insight,
      tags: body.tags || [],
      retainedAt: new Date().toISOString(),
    };

    const found = getStandaloneIncidents().find((i) => i.id === incidentId);
    if (found) {
      found.knowledgeEntry = knowledgeEntry;
    }

    return NextResponse.json(knowledgeEntry);
  } catch {
    return NextResponse.json({ detail: 'Invalid retain knowledge payload.' }, { status: 400 });
  }
}
