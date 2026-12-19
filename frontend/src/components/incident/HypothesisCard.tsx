'use client';

import type { Hypothesis } from '@/types';

interface HypothesisCardProps {
  hypothesis: Hypothesis;
  rank: number;
}

export default function HypothesisCard({ hypothesis, rank }: HypothesisCardProps) {
  const percentage = Math.round(hypothesis.confidence * 100);
  const evidence = [...(hypothesis.citations ?? []), ...hypothesis.supporting_evidence].filter(Boolean);
  const title = hypothesis.title || hypothesis.description;
  const confidenceColor = percentage >= 80 ? 'text-status-resolved' : percentage >= 50 ? 'text-severity-p3' : 'text-brand-secondary';
  const barColor = percentage >= 80 ? 'bg-status-resolved' : percentage >= 50 ? 'bg-severity-p3' : 'bg-brand-muted';

  return (
    <article className="ops-card p-4" aria-label={`Hypothesis ${rank}: ${title}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control border border-brand-border bg-brand-base font-mono text-xs tabular-nums text-brand-secondary">{rank}</span>
        <div className="min-w-0 flex-1">
          <span className="provenance-tag mb-1">Hypothesis</span>
          <h3 className="text-sm font-medium leading-snug text-primary">{title}</h3>
          <p className={`mt-1 font-mono text-xs tabular-nums ${confidenceColor}`}>{percentage}% confidence</p>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-base" role="progressbar" aria-label="Confidence" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-[width] duration-150 ${barColor}`} style={{ width: `${Math.max(0, Math.min(percentage, 100))}%` }} />
      </div>
      {evidence.length > 0 && (
        <div className="mt-3 border-t border-brand-border pt-3">
          <p className="mb-2 text-xs text-brand-muted">Cited evidence</p>
          <ul className="space-y-1.5">
            {evidence.map((citation, index) => <li key={`${citation}-${index}`} className="flex items-start gap-2 text-xs leading-relaxed text-brand-secondary"><span className="provenance-tag shrink-0">Evidence</span><span>{citation}</span></li>)}
          </ul>
        </div>
      )}
    </article>
  );
}
