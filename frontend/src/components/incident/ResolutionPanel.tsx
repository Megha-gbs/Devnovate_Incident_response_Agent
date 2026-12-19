import type { Resolution } from '@/types';

interface ResolutionPanelProps {
  resolution: Resolution;
}

export default function ResolutionPanel({ resolution }: ResolutionPanelProps) {
  const timestamp = new Date(resolution.resolvedAt);

  return (
    <section aria-labelledby="resolution-heading" className="ops-card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-3">
        <div>
          <h2 id="resolution-heading" className="text-base font-medium text-primary">Resolution recorded</h2>
          <p className="mt-1 text-xs text-brand-muted">Resolution details supplied by the operator.</p>
        </div>
        <span className="provenance-tag border-status-resolved/40 text-status-resolved">Resolved</span>
      </div>
      <div className="rounded-control border border-brand-border bg-brand-base p-4">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-primary">{resolution.summary}</p>
      </div>
      <div className="mt-3 flex flex-wrap justify-between gap-3 border-t border-brand-border pt-3 text-xs text-brand-secondary">
        <span>Recorded by {resolution.resolvedBy}</span>
        <time className="font-mono tabular-nums text-brand-muted" dateTime={resolution.resolvedAt}>
          {Number.isNaN(timestamp.getTime()) ? 'Time unavailable' : timestamp.toLocaleString()}
        </time>
      </div>
    </section>
  );
}
