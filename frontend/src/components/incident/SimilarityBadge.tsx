import { getSimilarityTier } from '@/types';
import type { SimilarityTier } from '@/types';

interface SimilarityBadgeProps {
  score: number;
  showBar?: boolean;
}

const tiers: Record<SimilarityTier, { label: string; color: string; bar: string }> = {
  HIGH: { label: 'High match', color: 'text-status-resolved', bar: 'bg-status-resolved' },
  MEDIUM: { label: 'Moderate match', color: 'text-severity-p3', bar: 'bg-severity-p3' },
  LOW: { label: 'Low match', color: 'text-brand-secondary', bar: 'bg-brand-muted' },
};

export default function SimilarityBadge({ score, showBar = true }: SimilarityBadgeProps) {
  const tier = getSimilarityTier(score);
  const percent = Math.round(score * 100);
  const config = tiers[tier];
  const width = Math.max(0, Math.min(percent, 100));

  return (
    <span className="inline-flex items-center gap-2">
      <span className={`provenance-tag ${config.color}`}>{config.label}</span>
      <span className="font-mono text-xs tabular-nums text-brand-secondary">{percent}%</span>
      {showBar && <span className="h-1.5 w-14 overflow-hidden rounded-full bg-brand-base" aria-hidden="true"><span className={`block h-full ${config.bar}`} style={{ width: `${width}%` }} /></span>}
      <span className="sr-only">{config.label}: {percent}%</span>
    </span>
  );
}
