interface StatCardProps {
  label: string;
  value: number | string;
  accent?: 'active' | 'critical' | 'investigating' | 'resolved';
  sublabel?: string;
  trend?: string;
  badge?: string;
}

const accents = {
  active: 'text-brand-accent',
  critical: 'text-severity-p1',
  investigating: 'text-brand-secondary',
  resolved: 'text-status-resolved',
};

export default function StatCard({
  label,
  value,
  accent = 'active',
  sublabel,
  trend,
}: StatCardProps) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-brand-border py-3 sm:border-b-0 sm:border-r sm:px-4 sm:first:pl-0 sm:last:border-r-0">
      <div className="min-w-0">
        <p className="text-xs text-brand-secondary">{label}</p>
        {sublabel && <p className="mt-0.5 truncate text-xs text-brand-muted">{sublabel}</p>}
      </div>
      <p className={`font-mono text-2xl font-medium tabular-nums ${accents[accent]}`}>
        {value}
        {trend && <span className="ml-2 text-xs text-brand-muted">{trend}</span>}
      </p>
    </div>
  );
}
