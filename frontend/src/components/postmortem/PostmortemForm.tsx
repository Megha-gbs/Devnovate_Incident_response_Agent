'use client';

import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { createPostMortem } from '@/lib/api/incidents';
import type { Incident, Post_Mortem } from '@/types';
import { ApiError } from '@/types';
import PostmortemView from './PostmortemView';

interface PostmortemFormProps {
  incident: Incident;
  onComplete: (postMortem: Post_Mortem) => void;
}

interface Draft {
  rootCause: string;
  impact: string;
  timeline: string;
  actionItems: string[];
}

export default function PostmortemForm({ incident, onComplete }: PostmortemFormProps) {
  const id = useId();
  const draftKey = `opsmind:postmortem:${incident.id}`;
  const [rootCause, setRootCause] = useState(incident.postMortem?.rootCause ?? '');
  const [impact, setImpact] = useState(incident.postMortem?.impact ?? '');
  const [timeline, setTimeline] = useState(incident.postMortem?.timeline ?? '');
  const [actionItems, setActionItems] = useState<string[]>(incident.postMortem?.actionItems ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const savedDraft = window.localStorage.getItem(draftKey);
    if (!savedDraft || incident.postMortem) return;
    try {
      const draft = JSON.parse(savedDraft) as Partial<Draft>;
      setRootCause(draft.rootCause ?? '');
      setImpact(draft.impact ?? '');
      setTimeline(draft.timeline ?? '');
      setActionItems(draft.actionItems ?? []);
      setNotice('Draft restored from this browser.');
    } catch {
      window.localStorage.removeItem(draftKey);
    }
  }, [draftKey, incident.postMortem]);

  if (incident.postMortem) {
    return (
      <section aria-labelledby="postmortem-heading" className="ops-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-brand-border pb-3">
          <h2 id="postmortem-heading" className="text-base font-medium text-primary">Post-mortem</h2>
          <span className="provenance-tag border-status-resolved/40 text-status-resolved">Recorded</span>
        </div>
        <PostmortemView postMortem={incident.postMortem} />
      </section>
    );
  }
  if (incident.status !== 'resolved') return null;

  const saveDraft = () => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ rootCause, impact, timeline, actionItems } satisfies Draft));
      setNotice('Draft saved in this browser.');
      setApiError(null);
    } catch {
      setApiError('Unable to save a draft in this browser.');
    }
  };

  const updateAction = (index: number, value: string) => {
    setActionItems((items) => items.map((item, itemIndex) => itemIndex === index ? value : item));
  };

  async function submitPostmortem(event: FormEvent) {
    event.preventDefault();
    setApiError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const postMortem = await createPostMortem(incident.id, {
        rootCause: rootCause.trim(),
        impact: impact.trim(),
        timeline: timeline.trim(),
        actionItems: actionItems.map((item) => item.trim()).filter(Boolean),
      });
      window.localStorage.removeItem(draftKey);
      onComplete(postMortem);
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : 'Unable to save the post-mortem. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="postmortem-heading" className="ops-card p-5 sm:p-6">
      <div className="mb-4 border-b border-brand-border pb-3">
        <h2 id="postmortem-heading" className="text-base font-medium text-primary">Post-mortem</h2>
        <p className="mt-1 text-xs text-brand-muted">Document cause, impact, timeline, and follow-up actions.</p>
      </div>

      {apiError && <p role="alert" className="mb-4 rounded-control border border-severity-p1/40 bg-brand-base p-3 text-sm text-severity-p1">{apiError}</p>}
      {notice && <p role="status" className="mb-4 rounded-control border border-brand-border bg-brand-base p-3 text-sm text-brand-secondary">{notice}</p>}

      <form onSubmit={submitPostmortem} className="space-y-4">
        <div>
          <label htmlFor={`${id}-cause`} className="mb-1.5 block text-sm text-brand-secondary">Root cause</label>
          <textarea id={`${id}-cause`} rows={3} value={rootCause} onChange={(event) => setRootCause(event.target.value)} placeholder="What caused the incident?" className="ops-input resize-y font-mono text-sm" required />
        </div>
        <div>
          <label htmlFor={`${id}-impact`} className="mb-1.5 block text-sm text-brand-secondary">Customer and service impact</label>
          <textarea id={`${id}-impact`} rows={3} value={impact} onChange={(event) => setImpact(event.target.value)} placeholder="Who or what was affected, and for how long?" className="ops-input resize-y text-sm" required />
        </div>
        <div>
          <label htmlFor={`${id}-timeline`} className="mb-1.5 block text-sm text-brand-secondary">Incident timeline</label>
          <textarea id={`${id}-timeline`} rows={5} value={timeline} onChange={(event) => setTimeline(event.target.value)} placeholder="Add timestamps and the actions taken during the incident." className="ops-input resize-y font-mono text-sm" required />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm text-brand-secondary">Follow-up actions</legend>
          <div className="space-y-2">
            {actionItems.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                <input aria-label={`Follow-up action ${index + 1}`} value={item} onChange={(event) => updateAction(index, event.target.value)} placeholder="Describe an action" className="ops-input text-sm" />
                <button type="button" onClick={() => setActionItems((items) => items.filter((_, itemIndex) => itemIndex !== index))} className="btn-secondary shrink-0 px-3 text-xs" aria-label={`Remove follow-up action ${index + 1}`}>Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => setActionItems((items) => [...items, ''])} className="min-h-9 rounded-control px-3 text-sm text-brand-accent hover:bg-brand-accent-muted">Add follow-up action</button>
          </div>
        </fieldset>
        <div className="flex flex-wrap justify-between gap-3 border-t border-brand-border pt-4">
          <button type="button" onClick={saveDraft} disabled={submitting} className="btn-secondary text-sm">Save draft</button>
          <button type="submit" disabled={submitting} className="btn-primary text-sm" aria-busy={submitting}>{submitting ? 'Saving post-mortem…' : 'Save post-mortem'}</button>
        </div>
      </form>
    </section>
  );
}
