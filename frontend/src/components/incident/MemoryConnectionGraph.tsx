'use client';

import type { Memory } from '@/types';
import { getSimilarityTier } from '@/types';
import SeverityBadge from '@/components/incidents/SeverityBadge';

interface MemoryConnectionGraphProps {
  currentIncidentId: string;
  currentTitle?: string;
  currentService?: string;
  memories: Memory[];
  onSelectMemory?: (memoryId: string) => void;
  selectedMemoryId?: string | null;
}

export default function MemoryConnectionGraph({
  currentIncidentId,
  currentTitle = 'Active incident',
  currentService,
  memories,
  onSelectMemory,
  selectedMemoryId,
}: MemoryConnectionGraphProps) {
  if (!memories.length) return null;

  const sortedMemories = [...memories].sort((a, b) => b.similarityScore - a.similarityScore);

  return (
    <section aria-label="Evidence and historical matches" className="mb-5 rounded-panel border border-brand-border bg-brand-base p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-brand-border pb-3">
        <div>
          <h3 className="text-sm font-medium text-primary">Evidence-to-memory correlation</h3>
          <p className="mt-0.5 text-xs text-brand-muted">Historical cases ranked by the returned similarity score</p>
        </div>
        <span className="provenance-tag">{sortedMemories.length} historical {sortedMemories.length === 1 ? 'match' : 'matches'}</span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(200px,0.8fr)_minmax(0,2fr)]">
        <div className="rounded-control border border-brand-border-light bg-brand-surface p-3">
          <span className="provenance-tag border-brand-accent/40 bg-brand-accent-muted text-brand-accent">Observed</span>
          <p className="mt-2 line-clamp-2 text-sm font-medium text-primary">{currentTitle}</p>
          <p className="mt-1 font-mono text-xs text-brand-secondary">{currentIncidentId}{currentService ? ` · ${currentService}` : ''}</p>
        </div>

        <ol className="space-y-2">
          {sortedMemories.map((memory) => {
            const tier = getSimilarityTier(memory.similarityScore);
            const percent = Math.round(memory.similarityScore * 100);
            const selected = selectedMemoryId === memory.id;
            const barColor = tier === 'HIGH' ? 'bg-status-resolved' : tier === 'MEDIUM' ? 'bg-severity-p3' : 'bg-brand-muted';

            return (
              <li key={memory.id}>
                <button
                  type="button"
                  onClick={() => onSelectMemory?.(memory.id)}
                  aria-pressed={selected}
                  className={`w-full rounded-control border p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent ${selected ? 'border-brand-accent bg-brand-accent-muted' : 'border-brand-border bg-brand-surface hover:border-brand-border-light hover:bg-brand-surface-2'}`}
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="provenance-tag">Historical</span>
                    <span className="font-mono text-xs text-primary">{memory.incidentId}</span>
                    <SeverityBadge severity={memory.severity} size="xs" />
                    <span className="ml-auto font-mono text-xs tabular-nums text-brand-secondary">{percent}%</span>
                  </span>
                  <span className="mt-2 block truncate text-sm text-primary">{memory.title}</span>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-brand-surface-3" aria-hidden="true">
                    <span className={`block h-full rounded-full ${barColor}`} style={{ width: `${Math.max(0, Math.min(percent, 100))}%` }} />
                  </span>
                  {memory.relevanceExplanation && (
                    <span className="mt-2 block text-xs leading-relaxed text-brand-secondary">{memory.relevanceExplanation}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
