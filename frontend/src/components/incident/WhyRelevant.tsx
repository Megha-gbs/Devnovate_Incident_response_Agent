'use client';

import { useState } from 'react';

interface WhyRelevantProps {
  explanation: string;
  resolution?: string;
  rootCause?: string;
  defaultExpanded?: boolean;
}

export default function WhyRelevant({ explanation, resolution, rootCause, defaultExpanded = true }: WhyRelevantProps) {
  const [showDetails, setShowDetails] = useState(defaultExpanded);
  const hasDetails = Boolean(resolution || rootCause);

  return (
    <div className="mt-3 space-y-2">
      <div className="rounded-control border border-brand-border bg-brand-base p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="provenance-tag">Historical context</span>
          {hasDetails && <button type="button" onClick={() => setShowDetails((shown) => !shown)} aria-expanded={showDetails} className="min-h-9 rounded-control px-2 text-xs text-brand-secondary hover:bg-brand-surface-2 hover:text-primary">{showDetails ? 'Hide details' : 'Show details'}</button>}
        </div>
        <p className="text-sm leading-relaxed text-brand-secondary">{explanation}</p>
      </div>
      {showDetails && hasDetails && (
        <div className="grid gap-2 sm:grid-cols-2">
          {rootCause && <div className="rounded-control border border-brand-border p-3"><p className="text-xs text-brand-muted">Historical root cause</p><p className="mt-1 text-sm leading-relaxed text-primary">{rootCause}</p></div>}
          {resolution && <div className="rounded-control border border-brand-border p-3"><p className="text-xs text-brand-muted">Historical resolution</p><p className="mt-1 text-sm leading-relaxed text-primary">{resolution}</p></div>}
        </div>
      )}
    </div>
  );
}
