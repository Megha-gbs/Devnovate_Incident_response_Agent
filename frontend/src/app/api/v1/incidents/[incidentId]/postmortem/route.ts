import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import type { Post_Mortem } from '@/types';

export async function POST(
  request: Request,
  { params }: { params: { incidentId: string } },
) {
  try {
    const { incidentId } = params;
    const rawBody = await request.text();
    const proxied = await proxyBackendRequest(`/incidents/${incidentId}/postmortem`, {
      method: 'POST',
      body: rawBody,
    });
    if (proxied) return proxied;

    const body = JSON.parse(rawBody);
    const postMortem: Post_Mortem = {
      incidentId,
      rootCause: body.rootCause,
      impact: body.impact,
      timeline: body.timeline,
      actionItems: body.actionItems || [],
      authoredAt: new Date().toISOString(),
    };

    const found = getStandaloneIncidents().find((i) => i.id === incidentId);
    if (found) {
      found.postMortem = postMortem;
    }

    return NextResponse.json(postMortem);
  } catch {
    return NextResponse.json({ detail: 'Invalid post-mortem payload.' }, { status: 400 });
  }
}
