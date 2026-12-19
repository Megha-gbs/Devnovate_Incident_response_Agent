'use client';

import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { resolveIncident } from '@/lib/api/incidents';
import type { Incident } from '@/types';
import { ApiError } from '@/types';
import ResolutionPanel from './ResolutionPanel';

interface ResolutionFormProps {
  incident: Incident;
  onResolved: (updated: Incident) => void;
}

export default function ResolutionForm({ incident, onResolved }: ResolutionFormProps) {
  const id = useId();
  const [rootCause, setRootCause] = useState('');
  const [summary, setSummary] = useState('');
  const [resolvedBy, setResolvedBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  if (incident.status === 'resolved' && incident.resolution) return <ResolutionPanel resolution={incident.resolution} />;
  if (incident.status !== 'active') return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setApiError(null);
    if (!rootCause.trim() || !summary.trim() || !resolvedBy.trim()) {
      setApiError('Enter the root cause, resolution, and responsible operator or team.');
      return;
    }

    setSubmitting(true);
    try {
      const resolutionText = `Root cause: ${rootCause.trim()}\n\nResolution: ${summary.trim()}`;
      const updated = await resolveIncident(incident.id, {
        summary: resolutionText,
        rootCause: rootCause.trim(),
        root_cause: rootCause.trim(),
        resolution: summary.trim(),
        remediation: summary.trim(),
        resolvedBy: resolvedBy.trim(),
        resolved_by: resolvedBy.trim(),
      });
      onResolved(updated);
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : 'Unable to resolve this incident. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="resolution-section" aria-labelledby="resolution-form-heading" className="ops-card p-5 sm:p-6">
      <div className="mb-4 border-b border-brand-border pb-3">
        <h2 id="resolution-form-heading" className="text-base font-medium text-primary">Resolve incident</h2>
        <p className="mt-1 text-xs text-brand-muted">Record the verified cause and remediation before closing.</p>
        {(incident.lifecycleStatus ?? '').toUpperCase() === 'NEW' && (
          <p className="mt-2 rounded-control border border-brand-border bg-brand-base px-3 py-2 text-xs text-brand-secondary">
            This incident is currently NEW. Submitting a verified resolution will begin the investigation workflow and close the incident.
          </p>
        )}
      </div>
      {apiError && <p role="alert" className="mb-4 rounded-control border border-severity-p1/40 bg-brand-base p-3 text-sm text-severity-p1">{apiError}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor={`${id}-root-cause`} className="mb-1.5 block text-sm text-brand-secondary">Root cause</label>
          <textarea id={`${id}-root-cause`} rows={3} value={rootCause} onChange={(event) => setRootCause(event.target.value)} placeholder="What caused the incident?" className="ops-input resize-y font-mono text-sm" required />
        </div>
        <div>
          <label htmlFor={`${id}-resolution`} className="mb-1.5 block text-sm text-brand-secondary">Verified resolution</label>
          <textarea id={`${id}-resolution`} rows={3} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="What was changed, and how was recovery verified?" className="ops-input resize-y font-mono text-sm" required />
        </div>
        <div>
          <label htmlFor={`${id}-operator`} className="mb-1.5 block text-sm text-brand-secondary">Resolved by</label>
          <input id={`${id}-operator`} value={resolvedBy} onChange={(event) => setResolvedBy(event.target.value)} placeholder="Operator or team name" className="ops-input text-sm" required />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full text-sm" aria-busy={submitting}>{submitting ? 'Recording resolution…' : 'Resolve incident'}</button>
      </form>
    </section>
  );
}
