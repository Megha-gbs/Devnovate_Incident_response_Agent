'use client';

import { useState } from 'react';
import type { InvestigationStep } from '@/types';
import InvestigationStepModal from './InvestigationStepModal';

interface InvestigationStepsPanelProps {
  steps?: InvestigationStep[];
  onUpdateStep: (stepId: string, status: InvestigationStep['status'], notes?: string) => Promise<void>;
}

export default function InvestigationStepsPanel({ steps = [], onUpdateStep }: InvestigationStepsPanelProps) {
  const [activeModalStep, setActiveModalStep] = useState<InvestigationStep | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const sorted = [...(Array.isArray(steps) ? steps : [])].sort((a, b) => a.order - b.order);
  const doneCount = sorted.filter((step) => step.status === 'done' || step.status === 'skipped').length;
  const pctComplete = sorted.length ? Math.round((doneCount / sorted.length) * 100) : 0;

  const updateStatus = async (stepId: string, status: InvestigationStep['status']) => {
    setUpdatingId(stepId);
    try {
      await onUpdateStep(stepId, status);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section aria-labelledby="steps-heading" className="ops-card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-3">
        <div>
          <h2 id="steps-heading" className="text-base font-medium text-primary">Investigation steps</h2>
          <p className="mt-1 text-xs text-brand-muted">Track each diagnostic action and record its outcome.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-brand-base" aria-hidden="true">
            <span className="block h-full rounded-full bg-brand-accent transition-[width] duration-150" style={{ width: `${pctComplete}%` }} />
          </span>
          <span className="font-mono text-xs tabular-nums text-brand-secondary">{doneCount}/{sorted.length}</span>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="py-6 text-center text-sm text-brand-muted">No investigation steps have been recorded.</p>
      ) : (
        <ol className="space-y-3">
          {sorted.map((step) => {
            const done = step.status === 'done';
            const skipped = step.status === 'skipped';
            const inProgress = step.status === 'in_progress';
            const isBusy = updatingId === step.id;
            const stateClass = done
              ? 'border-status-resolved/40'
              : skipped
                ? 'border-brand-border opacity-75'
                : inProgress
                  ? 'border-brand-accent/50'
                  : 'border-brand-border';

            return (
              <li key={step.id} className={`rounded-control border bg-brand-surface p-4 ${stateClass}`}>
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-brand-border bg-brand-base font-mono text-xs tabular-nums text-brand-secondary">
                    {String(step.order).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className={`text-sm font-medium ${skipped ? 'text-brand-muted line-through' : 'text-primary'}`}>{step.action}</h3>
                      <span className={`provenance-tag ${done ? 'border-status-resolved/40 text-status-resolved' : inProgress ? 'border-brand-accent/40 text-brand-accent' : ''}`}>
                        {step.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-brand-secondary">{step.rationale}</p>
                    {step.notes && <p className="mt-2 rounded border border-brand-border bg-brand-base p-2 font-mono text-xs text-brand-secondary">{step.notes}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-brand-border pt-3" role="group" aria-label={`Actions for step ${step.order}`}>
                      <button type="button" onClick={() => updateStatus(step.id, 'done')} disabled={isBusy} className="btn-secondary min-h-9 text-xs">Mark done</button>
                      <button type="button" onClick={() => updateStatus(step.id, 'skipped')} disabled={isBusy} className="btn-secondary min-h-9 text-xs">Mark skipped</button>
                      {!done && !skipped && <button type="button" onClick={() => updateStatus(step.id, 'in_progress')} disabled={isBusy} className="btn-secondary min-h-9 text-xs">Set in progress</button>}
                      <button type="button" onClick={() => setActiveModalStep(step)} className="min-h-9 rounded-control px-3 text-xs text-brand-secondary hover:bg-brand-surface-2 hover:text-primary">Edit notes</button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <InvestigationStepModal
        step={activeModalStep}
        isOpen={Boolean(activeModalStep)}
        onClose={() => setActiveModalStep(null)}
        onSave={onUpdateStep}
      />
    </section>
  );
}
