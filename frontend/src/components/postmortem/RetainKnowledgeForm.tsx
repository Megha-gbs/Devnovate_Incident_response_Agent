'use client';

import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { retainKnowledge } from '@/lib/api/incidents';
import type { Incident, Knowledge_Entry } from '@/types';
import { ApiError } from '@/types';
import Toast from '@/components/shared/Toast';

interface RetainKnowledgeFormProps {
  incident: Incident;
  onRetained: (entry: Knowledge_Entry) => void;
}

export default function RetainKnowledgeForm({ incident, onRetained }: RetainKnowledgeFormProps) {
  const id = useId();
  const [insight, setInsight] = useState(incident.postMortem?.rootCause ?? '');
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);

  if (incident.knowledgeEntry) {
    const retained = incident.knowledgeEntry;
    return (
      <section aria-labelledby="retain-heading" className="ops-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brand-border pb-4">
          <div>
            <h2 id="retain-heading" className="text-base font-medium text-primary">Knowledge retained</h2>
            <p className="mt-1 text-xs text-brand-secondary">This incident is available for future investigations.</p>
          </div>
          <span className="provenance-tag border-status-resolved/40 text-status-resolved">Retained</span>
        </div>
        <div className="mt-4 rounded-control border border-brand-border bg-brand-base p-4">
          <p className="text-xs text-brand-muted">Retained insight</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-primary">{retained.insight}</p>
          {retained.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {retained.tags.map((tag) => <span key={tag} className="provenance-tag">{tag}</span>)}
            </div>
          )}
        </div>
        <p className="mt-3 font-mono text-xs tabular-nums text-brand-muted">
          Retained <time dateTime={retained.retainedAt}>{new Date(retained.retainedAt).toLocaleString()}</time>
        </p>
      </section>
    );
  }

  if (!incident.postMortem) return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setApiError(null);
    if (!insight.trim()) {
      setApiError('Add an insight before retaining knowledge.');
      return;
    }

    setSubmitting(true);
    const tags = tagsInput.split(',').map((tag) => tag.trim()).filter(Boolean);
    try {
      const entry = await retainKnowledge(incident.id, { insight: insight.trim(), tags });
      onRetained(entry);
      setShowToast(true);
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : 'Unable to retain knowledge. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section aria-labelledby="retain-heading" className="ops-card p-5 sm:p-6">
        <div className="mb-4 border-b border-brand-border pb-3">
          <h2 id="retain-heading" className="text-base font-medium text-primary">Retain knowledge</h2>
          <p className="mt-1 text-xs text-brand-muted">Record the reusable lesson from this resolved incident.</p>
        </div>

        {apiError && <p role="alert" className="mb-4 rounded-control border border-severity-p1/40 bg-brand-base p-3 text-sm text-severity-p1">{apiError}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor={`${id}-insight`} className="mb-1.5 block text-sm text-brand-secondary">Knowledge insight</label>
            <textarea
              id={`${id}-insight`}
              rows={4}
              value={insight}
              onChange={(event) => setInsight(event.target.value)}
              placeholder="Describe the lesson that may help during a future incident."
              className="ops-input resize-y font-mono text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor={`${id}-tags`} className="mb-1.5 block text-sm text-brand-secondary">Tags <span className="text-brand-muted">(optional, comma-separated)</span></label>
            <input
              id={`${id}-tags`}
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              placeholder="Service, subsystem, or failure mode"
              className="ops-input font-mono text-sm"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full" aria-busy={submitting}>
            {submitting ? 'Retaining knowledge…' : 'Approve and retain'}
          </button>
        </form>
      </section>

      {showToast && <Toast message="Knowledge retained for future investigations." type="success" onDismiss={() => setShowToast(false)} />}
    </>
  );
}
