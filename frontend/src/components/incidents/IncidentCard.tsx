import Link from 'next/link';
import type { Incident } from '@/types';
import SeverityBadge from './SeverityBadge';
import StatusBadge from './StatusBadge';

interface IncidentCardProps {
  incident: Incident;
  variant?: 'card' | 'row';
}

function relativeTime(iso: string): string {
  const timestamp = new Date(iso).getTime();
  if (!Number.isFinite(timestamp)) return 'Unknown time';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ${minutes % 60}m ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
}

export default function IncidentCard({ incident, variant = 'row' }: IncidentCardProps) {
  const status = incident.lifecycleStatus ?? (incident.status === 'resolved' ? 'RESOLVED' : 'ACTIVE');
  const hasAnalysis = incident.hasInvestigation || Boolean(incident.investigation);
  const memoryCount = incident.investigation?.memory.length;
  const commonContent = (
    <>
      <div className="flex min-w-0 flex-1 items-start gap-3.5 md:items-center">
        <span className="flex h-9 shrink-0 items-center rounded-control border border-brand-border bg-brand-base px-2.5 font-mono text-xs text-brand-accent">
          {incident.id}
        </span>
        <span className="min-w-0 flex-1">
          <span className="mb-1 flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-primary">{incident.title}</span>
            {hasAnalysis && (
              <span className="provenance-tag hidden sm:inline-flex">
                {memoryCount !== undefined ? `${memoryCount} historical matches` : 'Analysis available'}
              </span>
            )}
          </span>
          <span className="flex flex-wrap items-center gap-2 text-xs text-brand-muted">
            <span>{incident.service}</span>
            <span aria-hidden="true">·</span>
            <time className="font-mono tabular-nums" dateTime={incident.timestamp}>{relativeTime(incident.timestamp)}</time>
          </span>
        </span>
      </div>
      <span className="flex shrink-0 items-center justify-between gap-3 border-t border-brand-border pt-2 md:justify-end md:border-0 md:pt-0">
        <span className="flex items-center gap-2">
          <SeverityBadge severity={incident.severity} size="sm" />
          <StatusBadge status={status} size="sm" />
        </span>
        <svg className="h-4 w-4 text-brand-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
        </svg>
      </span>
    </>
  );

  if (variant === 'row') {
    return (
      <Link href={`/incidents/${incident.id}`} className="ops-card ops-card-hover flex flex-col gap-3 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent md:flex-row md:items-center md:justify-between">
        {commonContent}
      </Link>
    );
  }

  return (
    <Link href={`/incidents/${incident.id}`} className="ops-card ops-card-hover flex min-h-40 flex-col justify-between gap-4 p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent">
      {commonContent}
    </Link>
  );
}
