import { NextResponse } from 'next/server';
import { getStandaloneIncidents, proxyBackendRequest } from '@/lib/server/backendProxy';
import type { UpdateStepPayload, InvestigationStep } from '@/types';

export async function POST(
  request: Request,
  { params }: { params: { incidentId: string } },
) {
  try {
    const { incidentId } = params;
    const rawBody = await request.text();
    const proxied = await proxyBackendRequest(`/incidents/${incidentId}/steps`, {
      method: 'POST',
      body: rawBody,
    });
    if (proxied) return proxied;

    const payload: UpdateStepPayload = JSON.parse(rawBody);
    const found = getStandaloneIncidents().find((i) => i.id === incidentId);
    const existing = found?.investigation?.steps?.find((s) => s.id === payload.stepId);
    if (existing) {
      existing.status = payload.status;
      if (payload.notes !== undefined) existing.notes = payload.notes;
      return NextResponse.json(existing);
    }

    const updatedStep: InvestigationStep = {
      id: payload.stepId,
      action: `Step for ${incidentId}`,
      rationale: 'Updated via operational investigation workflow',
      status: payload.status,
      order: 1,
      notes: payload.notes,
    };
    return NextResponse.json(updatedStep);
  } catch {
    return NextResponse.json({ detail: 'Invalid step update payload.' }, { status: 400 });
  }
}
