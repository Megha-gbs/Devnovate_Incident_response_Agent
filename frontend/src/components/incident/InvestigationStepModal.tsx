'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { InvestigationStep } from '@/types';

interface InvestigationStepModalProps {
  step: InvestigationStep | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (stepId: string, status: InvestigationStep['status'], notes?: string) => Promise<void>;
}

export default function InvestigationStepModal({ step, isOpen, onClose, onSave }: InvestigationStepModalProps) {
  const [notes, setNotes] = useState(step?.notes ?? '');
  const [submitting, setSubmitting] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (step) setNotes(step.notes ?? '');
    if (!isOpen) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, step]);

  if (!isOpen || !step) return null;

  const save = async (status: InvestigationStep['status']) => {
    setSubmitting(true);
    try {
      await onSave(step.id, status, notes.trim() || undefined);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="step-modal-title">
      <div className="ops-card w-full max-w-lg p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-brand-border pb-3">
          <div>
            <p className="font-mono text-xs tabular-nums text-brand-muted">Step {String(step.order).padStart(2, '0')} · {step.status.replace('_', ' ')}</p>
            <h2 id="step-modal-title" className="mt-1 text-base font-medium text-primary">{step.action}</h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-control text-brand-secondary hover:bg-brand-surface-2 hover:text-primary" aria-label="Close dialog">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className="mb-4 rounded-control border border-brand-border bg-brand-base p-3">
          <p className="text-xs text-brand-muted">Reason for this step</p>
          <p className="mt-1 text-sm leading-relaxed text-brand-secondary">{step.rationale}</p>
        </div>
        <div className="mb-5">
          <label htmlFor="step-notes" className="mb-1.5 block text-sm text-brand-secondary">Operator notes</label>
          <textarea id="step-notes" rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Record observations or findings." className="ops-input resize-y font-mono text-sm" disabled={submitting} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-3">
          <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary text-sm">Cancel</button>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => save('skipped')} disabled={submitting} className="btn-secondary text-sm">Mark skipped</button>
            <button type="button" onClick={() => save('done')} disabled={submitting} className="btn-primary text-sm">{submitting ? 'Saving…' : 'Mark done'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
