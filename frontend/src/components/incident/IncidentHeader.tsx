'use client';

import Link from 'next/link';
import type { Incident } from '@/types';
import SeverityBadge from '@/components/incidents/SeverityBadge';
import StatusBadge from '@/components/incidents/StatusBadge';

interface IncidentHeaderProps {
  incident: Incident;
  onAnalyze?: () => void;
  onResolveClick?: () => void;
  isAnalyzing?: boolean;
}

export default function IncidentHeader({ incident, onAnalyze, onResolveClick, isAnalyzing }: IncidentHeaderProps) {
  const resolved = incident.status === 'resolved';
  const createdAt = new Date(incident.timestamp);

  return (
    <header className="ops-card mb-6 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-3">
        <Link href="/incidents" className="min-h-9 rounded-control px-2 py-2 text-sm text-brand-secondary hover:bg-brand-surface-2 hover:text-primary">Back to incidents</Link>
        <p className="font-mono text-xs tabular-nums text-brand-muted">
          {Number.isNaN(createdAt.getTime()) ? 'Created time unavailable' : <>Created <time dateTime={incident.timestamp}>{createdAt.toLocaleString()}</time></>}
          <span className="mx-2" aria-hidden="true">·</span>{incident.service}
        </p>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="provenance-tag font-mono text-brand-accent">{incident.id}</span>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.lifecycleStatus ?? incident.status} />
          </div>
          <h1 id="incident-title" className="text-xl font-medium leading-snug text-primary sm:text-2xl">{incident.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {onAnalyze && <button type="button" onClick={onAnalyze} disabled={isAnalyzing} className="btn-secondary text-sm">{isAnalyzing ? 'Analyzing…' : 'Analyze incident'}</button>}
          {!resolved && onResolveClick && <button type="button" onClick={onResolveClick} className="btn-primary text-sm">Resolve incident</button>}
        </div>
      </div>
    </header>
  );
}
