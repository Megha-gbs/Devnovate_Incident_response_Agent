import type { Timeline_Entry } from '@/types';

interface InvestigationTimelineProps {
  timeline?: Timeline_Entry[];
}

const actorLabel: Record<Timeline_Entry['actor'], string> = {
  system: 'System',
  user: 'Operator',
  ai: 'Analysis',
};

export default function InvestigationTimeline({ timeline = [] }: InvestigationTimelineProps) {
  const entries = [...(Array.isArray(timeline) ? timeline : [])].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  return (
    <section aria-labelledby="timeline-heading" className="ops-card p-5 sm:p-6">
      <div className="mb-4 border-b border-brand-border pb-3">
        <h2 id="timeline-heading" className="text-base font-medium text-primary">Investigation timeline</h2>
        <p className="mt-1 text-xs text-brand-muted">Recorded events for this investigation.</p>
      </div>
      {entries.length === 0 ? (
        <p className="py-4 text-sm text-brand-muted">No timeline events have been recorded.</p>
      ) : (
        <ol className="space-y-4">
          {entries.map((entry) => {
            const timestamp = new Date(entry.timestamp);
            return (
              <li key={entry.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-accent" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-medium text-primary">{entry.event}</p>
                    <time className="font-mono text-xs tabular-nums text-brand-muted" dateTime={entry.timestamp}>
                      {Number.isNaN(timestamp.getTime()) ? 'Time unavailable' : timestamp.toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-1 text-xs text-brand-secondary">{actorLabel[entry.actor]}</p>
                  {entry.detail && <p className="mt-1 text-sm leading-relaxed text-brand-secondary">{entry.detail}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
