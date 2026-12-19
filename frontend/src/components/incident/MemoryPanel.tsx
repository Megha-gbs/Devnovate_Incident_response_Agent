'use client';

import { useState } from 'react';
import type { Memory } from '@/types';
import MemoryCard from './MemoryCard';
import MemoryConnectionGraph from './MemoryConnectionGraph';

interface MemoryPanelProps {
  memory: Memory[];
  currentIncidentId?: string;
  currentTitle?: string;
  currentService?: string;
}

export default function MemoryPanel({
  memory = [],
  currentIncidentId = 'INC-ACTIVE',
  currentTitle = 'Active Incident Investigation',
  currentService,
}: MemoryPanelProps) {
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'all' | 'high-only'>('all');

  const sorted = [...(Array.isArray(memory) ? memory : [])].sort((a, b) => b.similarityScore - a.similarityScore);
  const displayedMemories =
    viewMode === 'high-only'
      ? sorted.filter(m => m.similarityScore >= 0.85)
      : sorted;

  const handleSelectMemory = (id: string) => {
    setSelectedMemoryId(prev => (prev === id ? null : id));
    const el = document.getElementById(`memory-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <section
      aria-label="Historical memory matches"
      aria-labelledby="memory-panel-heading"
      className="ops-card relative overflow-hidden p-5 sm:p-6"
    >

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5 pb-4 border-b border-brand-border/60">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">

            <h2
              id="memory-panel-heading"
              className="flex items-center gap-2 text-base font-medium text-primary sm:text-lg"
            >
              Historical matches
            </h2>
            <span className="provenance-tag">
              {sorted.length} {sorted.length === 1 ? 'incident returned' : 'incidents returned'}
            </span>
          </div>
          <p className="text-xs text-brand-muted">
Historical incident matches returned for this investigation.
          </p>
        </div>

        {/* View toggle if items exist */}
        {sorted.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-brand-muted">Filter</span>
            <div className="inline-flex rounded-control border border-brand-border bg-brand-base p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('all')}
                aria-pressed={viewMode === 'all'}
                className={`min-h-9 rounded-control px-2.5 py-1 text-xs font-mono font-medium transition-colors ${
                  viewMode === 'all'
                    ? 'bg-brand-surface-2 text-brand-accent'
                    : 'text-brand-muted hover:text-primary'
                }`}
              >
                All ({sorted.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('high-only')}
                aria-pressed={viewMode === 'high-only'}
                className={`min-h-9 rounded-control px-2.5 py-1 text-xs font-mono font-medium transition-colors ${
                  viewMode === 'high-only'
                    ? 'bg-brand-surface-2 text-brand-accent'
                    : 'text-brand-muted hover:text-primary'
                }`}
              >
                High match ({sorted.filter(m => m.similarityScore >= 0.85).length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Memory Connection Visual */}
      {sorted.length > 0 && (
        <MemoryConnectionGraph
          currentIncidentId={currentIncidentId}
          currentTitle={currentTitle}
          currentService={currentService}
          memories={sorted}
          selectedMemoryId={selectedMemoryId}
          onSelectMemory={handleSelectMemory}
        />
      )}

      {/* Memory Cards list */}
      {displayedMemories.length === 0 ? (
        <div className="text-center py-10 px-4 rounded-xl border border-dashed border-brand-border/80 bg-brand-base/40">
          <div className="w-12 h-12 rounded-full bg-brand-surface-2 flex items-center justify-center mx-auto mb-3 text-brand-muted">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <p className="text-sm font-medium text-primary">
            {viewMode === 'high-only'
              ? 'No high similarity (>85%) matches found.'
              : 'No sufficiently similar historical incidents found.'}
          </p>
          <p className="text-xs text-brand-muted mt-1 max-w-md mx-auto">
            {viewMode === 'high-only'
              ? 'Switch back to "All" to inspect moderate and low similarity patterns.'
              : 'No historical incidents were returned for this investigation.'}
          </p>
          {viewMode === 'high-only' && (
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className="mt-3 btn-secondary text-xs py-1.5 px-3"
            >
              Show all matches
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {displayedMemories.map((mem, i) => (
            <MemoryCard
              key={mem.id}
              memory={mem}
              rank={i + 1}
              isSelected={selectedMemoryId === mem.id}
              onSelect={() => handleSelectMemory(mem.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
