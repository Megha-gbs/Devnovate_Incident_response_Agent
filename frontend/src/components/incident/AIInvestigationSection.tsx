'use client';


import type { Incident, Investigation, InvestigationStep, ApiError } from '@/types';
import MemoryPanel from './MemoryPanel';
import HypothesisCard from './HypothesisCard';
import InvestigationStepsPanel from './InvestigationStepsPanel';
import InvestigationTimeline from './InvestigationTimeline';

interface AIInvestigationSectionProps {
  incident: Incident;
  investigation: Investigation | null;
  analyzing: boolean;
  error: ApiError | null;
  onAnalyze: () => Promise<void>;
  onUpdateStep: (stepId: string, status: InvestigationStep['status'], notes?: string) => Promise<void>;
}

export default function AIInvestigationSection({
  incident,
  investigation,
  analyzing,
  error,
  onAnalyze,
  onUpdateStep,
}: AIInvestigationSectionProps) {
  const isComplete = investigation?.status === 'complete';
  const completedAt = investigation?.createdAt
    ? new Date(investigation.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : null;

  const memories = Array.isArray(investigation?.memory) ? investigation.memory : [];
  const hypotheses = Array.isArray(investigation?.hypotheses) ? investigation.hypotheses : [];
  const steps = Array.isArray(investigation?.steps) ? investigation.steps : [];
  const timeline = Array.isArray(investigation?.timeline) ? investigation.timeline : [];

  return (
    <div className="space-y-6">
      <section aria-labelledby="ai-section-heading" className="ops-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="ai-section-heading" className="text-base font-medium text-primary sm:text-lg">Investigation analysis</h2>
              {analyzing && <span className="provenance-tag border-brand-accent/40 bg-brand-accent-muted text-brand-accent">In progress</span>}
              {isComplete && <span className="provenance-tag border-status-resolved/40 text-status-resolved">Complete</span>}
              {error && <span className="provenance-tag border-severity-p1/40 text-severity-p1">Unavailable</span>}
            </div>
            <p className="mt-1 text-xs text-brand-muted">
              {isComplete ? `Completed at ${completedAt}` : 'Review observed evidence and historical incident matches.'}
            </p>
          </div>

          {!analyzing && (
            <button type="button" onClick={onAnalyze} className="btn-primary text-sm">
              {isComplete ? 'Run analysis again' : 'Analyze incident'}
            </button>
          )}
        </div>

        {analyzing && (
          <div className="mt-5 flex items-center gap-3 rounded-control border border-brand-border bg-brand-base p-4" role="status" aria-live="polite">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-accent" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-primary">Analysis in progress</p>
              <p className="mt-1 text-xs text-brand-muted">Collecting incident evidence and checking historical matches.</p>
            </div>
          </div>
        )}

        {error && !analyzing && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-control border border-severity-p1/40 bg-brand-base p-4" role="alert">
            <p className="text-sm text-primary">Analysis unavailable: {error.message}</p>
            <button type="button" onClick={onAnalyze} className="btn-secondary text-xs">Retry</button>
          </div>
        )}

        {isComplete && investigation?.summary && (
          <div className="mt-5 rounded-control border border-brand-border bg-brand-surface-2 p-4">
            <p className="text-xs font-medium text-brand-secondary">Analysis summary</p>
            <p className="mt-2 text-sm leading-relaxed text-primary">{investigation.summary}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-brand-border pt-3 font-mono text-xs tabular-nums text-brand-secondary">
              <span>Historical matches: {memories.length}</span>
              <span>Hypotheses: {hypotheses.length}</span>
              <span>Steps: {steps.length}</span>
            </div>
          </div>
        )}
      </section>

      {isComplete && investigation && (
        <>
          <MemoryPanel
            memory={memories}
            currentIncidentId={incident.id}
            currentTitle={incident.title}
            currentService={incident.service}
          />

          {hypotheses.length > 0 && (
            <section aria-labelledby="hypotheses-heading" className="ops-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-brand-border pb-3">
                <div>
                  <h2 id="hypotheses-heading" className="text-base font-medium text-primary">Hypotheses</h2>
                  <p className="mt-1 text-xs text-brand-muted">Possible explanations generated from available evidence.</p>
                </div>
                <span className="font-mono text-xs tabular-nums text-brand-secondary">{hypotheses.length}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {[...hypotheses]
                  .sort((a, b) => b.confidence - a.confidence)
                  .map((hypothesis, index) => <HypothesisCard key={hypothesis.id} hypothesis={hypothesis} rank={index + 1} />)}
              </div>
            </section>
          )}

          <InvestigationStepsPanel
            steps={steps}
            onUpdateStep={onUpdateStep}
          />
          <InvestigationTimeline timeline={timeline} />
        </>
      )}
    </div>
  );
}
