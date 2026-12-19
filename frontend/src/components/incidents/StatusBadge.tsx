type IncidentStatus = 'active' | 'investigating' | 'resolved' | 'failed' | 'pending';

interface StatusBadgeProps {
  status: IncidentStatus | string;
  size?: 'xs' | 'sm' | 'md';
}

const knownStatuses: Record<string, { label: string; color: string }> = {
  new: { label: 'New', color: 'text-brand-secondary' },
  active: { label: 'Active', color: 'text-brand-secondary' },
  investigating: { label: 'Investigating', color: 'text-brand-accent' },
  awaiting_approval: { label: 'Awaiting approval', color: 'text-severity-p3' },
  remediating: { label: 'Remediating', color: 'text-brand-accent' },
  verifying: { label: 'Verifying', color: 'text-brand-accent' },
  resolved: { label: 'Resolved', color: 'text-status-resolved' },
  failed: { label: 'Failed', color: 'text-severity-p1' },
  pending: { label: 'Pending', color: 'text-brand-muted' },
};

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const statusKey = status.toLowerCase();
  const config = knownStatuses[statusKey] ?? {
    label: status.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase()),
    color: 'text-brand-secondary',
  };
  const sizeClasses = {
    xs: 'px-2 py-0.5 text-[10px]',
    sm: 'px-2.5 py-1 text-[11px]',
    md: 'px-3 py-1 text-xs',
  }[size];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-tag border border-brand-border bg-brand-base font-medium ${config.color} ${sizeClasses}`} aria-label={`Status: ${config.label}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusKey === 'resolved' ? 'bg-status-resolved' : statusKey === 'failed' ? 'bg-severity-p1' : statusKey === 'investigating' || statusKey === 'awaiting_approval' || statusKey === 'remediating' || statusKey === 'verifying' ? 'bg-brand-accent' : 'bg-brand-muted'}`} aria-hidden="true" />
      {config.label}
    </span>
  );
}
