'use client';

import type { Memory } from '@/types';
import { getSimilarityTier } from '@/types';
import SimilarityBadge from './SimilarityBadge';
import WhyRelevant from './WhyRelevant';
import SeverityBadge from '@/components/incidents/SeverityBadge';

interface MemoryCardProps {
  memory: Memory;
  rank?: number;
  isSelected?: boolean;
  onSelect?: () => void;
}

export default function MemoryCard({
  memory,
  rank,
  isSelected,
  onSelect,
}: MemoryCardProps) {
  const tier = getSimilarityTier(memory.similarityScore);
  const resolvedDate = new Date(memory.resolvedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const tierStyles = {
    HIGH: 'border-status-resolved/40',
    MEDIUM: 'border-severity-p3/40',
    LOW: 'border-brand-border',
  };

  return (
    <article className={`ops-card w-full p-4 sm:p-5 ${tierStyles[tier]} ${isSelected ? 'border-brand-accent bg-brand-accent-muted' : ''}`}>
      <button
        type="button"
        id={`memory-${memory.id}`}
        onClick={onSelect}
        aria-pressed={isSelected}
        className="block w-full rounded-control text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent"
        aria-label={`Select historical incident ${memory.incidentId}: ${memory.title}`}
      >
        <span className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
          <span className="flex flex-wrap items-center gap-2">
            {rank !== undefined && (
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-brand-border bg-brand-base font-mono text-xs tabular-nums text-brand-muted">
                {rank}
              </span>
            )}
            <span className="rounded border border-brand-border bg-brand-base px-2 py-0.5 font-mono text-xs text-primary">
              {memory.incidentId}
            </span>
            <SeverityBadge severity={memory.severity} size="xs" />
            <span className="font-mono text-xs text-brand-muted">{memory.service}</span>
          </span>
          <SimilarityBadge score={memory.similarityScore} />
        </span>
        <span className="block text-sm font-medium leading-snug text-primary sm:text-base">
          {memory.title}
        </span>
        <span className="mt-2 flex items-center gap-2 font-mono text-xs text-brand-muted">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Resolved <time dateTime={memory.resolvedAt}>{resolvedDate}</time></span>
        </span>
      </button>
      <WhyRelevant
        explanation={memory.relevanceExplanation}
        rootCause={memory.rootCause}
        resolution={memory.resolution}
      />
    </article>
  );
}
