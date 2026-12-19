import type { Severity } from '@/types';

interface SeverityBadgeProps {
  severity: Severity;
  size?: 'xs' | 'sm' | 'md';
}

const severityStyles: Record<Severity, string> = {
  P1: 'border-severity-p1/40 text-severity-p1',
  P2: 'border-severity-p2/40 text-severity-p2',
  P3: 'border-severity-p3/40 text-severity-p3',
  P4: 'border-brand-border text-brand-secondary',
};

export default function SeverityBadge({ severity, size = 'sm' }: SeverityBadgeProps) {
  const sizeClasses = {
    xs: 'px-2 py-0.5 text-[10px]',
    sm: 'px-2.5 py-1 text-[11px]',
    md: 'px-3 py-1 text-xs',
  }[size];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-tag border bg-brand-base font-mono font-medium tabular-nums ${severityStyles[severity] ?? severityStyles.P3} ${sizeClasses}`} aria-label={`Severity: ${severity}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${severity === 'P1' ? 'bg-severity-p1' : severity === 'P2' ? 'bg-severity-p2' : severity === 'P3' ? 'bg-severity-p3' : 'bg-severity-p4'}`} aria-hidden="true" />
      {severity}
    </span>
  );
}
