'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useIncidents } from '@/hooks/useIncidents';
import { setMockMode } from '@/lib/api/client';
import StatCard from './StatCard';
import IncidentCard from '@/components/incidents/IncidentCard';

function DashboardSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading dashboard">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-2">
        <div className="skeleton h-8 w-64 rounded-lg" />
        <div className="skeleton h-4 w-96 rounded-md" />
      </div>

      <div className="grid grid-cols-2 rounded-panel border border-brand-border bg-brand-surface px-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center justify-between gap-3 border-b border-brand-border py-3 sm:border-b-0 sm:border-r sm:px-4 sm:last:border-r-0">
            <div className="space-y-2">
              <div className="skeleton h-3 w-20 rounded" />
              <div className="skeleton h-3 w-24 rounded" />
            </div>
            <div className="skeleton h-7 w-10 rounded-control" />
          </div>
        ))}
      </div>

      {/* Severity distribution skeleton */}
      <div className="ops-card p-5 space-y-3">
        <div className="skeleton h-4 w-48 rounded" />
        <div className="skeleton h-3 w-full rounded" />
      </div>

      {/* Table Skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="ops-card p-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="skeleton h-8 w-20 rounded-md" />
              <div className="space-y-2">
                <div className="skeleton h-4 w-56 rounded" />
                <div className="skeleton h-3 w-32 rounded" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="skeleton h-6 w-20 rounded-full" />
              <div className="skeleton h-6 w-24 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardClient() {
  const { incidents, loading, error, retry, isMock } = useIncidents();
  const [filter, setFilter] = useState<'all' | 'critical' | 'investigating' | 'resolved'>('all');
  const [tableSearch, setTableSearch] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center ops-card border-severity-p1/40" role="alert">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-panel border border-severity-p1/40 bg-brand-base text-severity-p1">
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        {error.status > 0 && (
          <span className="mb-2 rounded-control border border-severity-p1/40 bg-brand-base px-2.5 py-1 font-mono text-xs text-severity-p1">
            HTTP {error.status}
          </span>
        )}
        <h2 className="mb-2 text-lg font-medium text-primary">Unable to load incidents</h2>
        <p className="text-sm text-brand-secondary max-w-md mb-6 leading-relaxed">
          {error.message}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={retry}
            className="btn-primary text-xs"
            aria-label="Retry loading incidents"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            Try again
          </button>
          {!isMock && (
            <button
              onClick={() => setMockMode(true)}
              className="btn-secondary text-xs"
              title="Switch to isolated mock data to preview without active backend"
            >
              Switch to demo data
            </button>
          )}
        </div>
      </div>
    );
  }

  const isP1 = (i: typeof incidents[0]) =>
    i.severity === 'P1' ||
    (i.severity as string)?.toUpperCase() === 'CRITICAL' ||
    i.priority === 'P1' ||
    i.priority === 'CRITICAL';

  const lifecycle = (incident: (typeof incidents)[number]) =>
    (incident.lifecycleStatus ?? '').toUpperCase();
  const isResolved = (incident: (typeof incidents)[number]) =>
    incident.status === 'resolved' || lifecycle(incident) === 'RESOLVED';
  const isInvestigating = (incident: (typeof incidents)[number]) => {
    const state = lifecycle(incident);
    const activeStates = ['INVESTIGATING', 'AWAITING_APPROVAL', 'REMEDIATING', 'VERIFYING'];
    if (state) return activeStates.includes(state);
    return !isResolved(incident) && (incident.hasInvestigation === true || Boolean(incident.investigation));
  };

  const activeIncidents = incidents.filter((incident) => !isResolved(incident));
  const resolvedIncidents = incidents.filter(isResolved);
  const criticalIncidents = incidents.filter((incident) => isP1(incident) && !isResolved(incident));
  const investigatingIncidents = incidents.filter(isInvestigating);

  // Severity Distribution counts
  const p1Count = incidents.filter(isP1).length;
  const p2Count = incidents.filter((i) => i.severity === 'P2' || (i.severity as string)?.toUpperCase() === 'HIGH').length;
  const p3Count = incidents.filter((i) => i.severity === 'P3' || (i.severity as string)?.toUpperCase() === 'MEDIUM').length;
  const p4Count = incidents.filter((i) => i.severity === 'P4' || (i.severity as string)?.toUpperCase() === 'LOW').length;
  const total = incidents.length || 1;

  // Filter and sort incidents
  const filtered = incidents.filter((inc) => {
    if (filter === 'critical') return isP1(inc) && !isResolved(inc);
    if (filter === 'investigating') return isInvestigating(inc);
    if (filter === 'resolved') return isResolved(inc);
    return true;
  }).filter((inc) => {
    if (!tableSearch.trim()) return true;
    const q = tableSearch.toLowerCase();
    return (
      inc.title.toLowerCase().includes(q) ||
      inc.id.toLowerCase().includes(q) ||
      inc.service.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  return (
    <div className="space-y-6">
      {/* Header section with operational status */}
      <header className="flex flex-col gap-4 border-b border-brand-border pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="mb-1 text-xs font-medium text-brand-muted">Incident response workspace</div>
          <h1 className="text-2xl font-medium text-primary md:text-3xl">
            Incident Intelligence
          </h1>
          <p className="text-xs md:text-sm text-brand-secondary mt-1">
            Monitor active incidents and investigate using organizational memory.
            {isMock && (
              <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-medium text-brand-accent bg-brand-accent-muted px-2 py-0.5 rounded-tag border border-brand-accent/30">
Demo data
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/incidents/new"
            className="btn-primary px-4 py-2.5 text-xs font-medium md:text-sm"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Create incident
          </Link>
        </div>
      </header>

      {/* Compact operational summary */}
      <section aria-label="Incident summary statistics">
        <div className="grid grid-cols-2 rounded-panel border border-brand-border bg-brand-surface px-4 sm:grid-cols-4">
          <StatCard
            label="Active"
            value={activeIncidents.length}
            accent="active"
            sublabel="All unresolved"

          />
          <StatCard
            label="P1 open"
            value={criticalIncidents.length}
            accent="critical"
            sublabel="Open priority 1"

          />
          <StatCard
            label="Investigating"
            value={investigatingIncidents.length}
            accent="investigating"
            sublabel="Analysis or approval underway"

          />
          <StatCard
            label="Resolved"
            value={resolvedIncidents.length}
            accent="resolved"
            sublabel="Closed incidents"

          />
        </div>
      </section>

      {/* Meaningful SRE Telemetry Bar */}
      <section className="ops-card space-y-4 p-5" aria-label="Severity distribution">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-medium text-primary">
              <svg className="h-4 w-4 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5" />
              </svg>
              Severity distribution
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Incident count by priority
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
            <span className="flex items-center gap-1.5 text-severity-p1">
              <span className="h-2 w-2 rounded-full bg-severity-p1" aria-hidden="true" /> P1: {p1Count}
            </span>
            <span className="flex items-center gap-1.5 text-severity-p2">
              <span className="h-2 w-2 rounded-full bg-severity-p2" aria-hidden="true" /> P2: {p2Count}
            </span>
            <span className="flex items-center gap-1.5 text-severity-p3">
              <span className="h-2 w-2 rounded-full bg-severity-p3" aria-hidden="true" /> P3: {p3Count}
            </span>
            <span className="flex items-center gap-1.5 text-brand-muted">
              <span className="h-2 w-2 rounded-full bg-severity-p4" aria-hidden="true" /> P4: {p4Count}
            </span>
          </div>
        </div>

        {/* Severity Progress Distribution Bar */}
        <div className="flex h-2.5 w-full overflow-hidden rounded-full border border-brand-border bg-brand-base" role="img" aria-label={`Severity distribution: ${p1Count} priority 1, ${p2Count} priority 2, ${p3Count} priority 3, ${p4Count} priority 4 incidents`}>
          {p1Count > 0 && (
            <div
              style={{ width: `${(p1Count / total) * 100}%` }}
              className="bg-severity-p1 transition-[width] duration-150"
              title={`P1: ${p1Count}`}
            />
          )}
          {p2Count > 0 && (
            <div
              style={{ width: `${(p2Count / total) * 100}%` }}
              className="bg-severity-p2 transition-[width] duration-150"
              title={`P2: ${p2Count}`}
            />
          )}
          {p3Count > 0 && (
            <div
              style={{ width: `${(p3Count / total) * 100}%` }}
              className="bg-severity-p3 transition-[width] duration-150"
              title={`P3: ${p3Count}`}
            />
          )}
          {p4Count > 0 && (
            <div
              style={{ width: `${(p4Count / total) * 100}%` }}
              className="bg-severity-p4 transition-[width] duration-150"
              title={`P4: ${p4Count}`}
            />
          )}
        </div>
      </section>

      {/* Incident List Section */}
      <section aria-label="Incident directory table" className="space-y-4">
        {/* Table Controls: Filter pills, Search, View Mode */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'All incidents', count: incidents.length },
              { id: 'critical', label: 'Critical P1', count: criticalIncidents.length },
              { id: 'investigating', label: 'Investigating', count: investigatingIncidents.length },
              { id: 'resolved', label: 'Resolved', count: resolvedIncidents.length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                aria-pressed={filter === tab.id}
                className={`min-h-9 rounded-control border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === tab.id
                    ? 'border-brand-accent bg-brand-accent-muted text-brand-accent'
                    : 'border-brand-border bg-brand-surface-2 text-brand-secondary hover:text-primary'
                }`}
              >
                {tab.label}
                <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                  filter === tab.id ? 'bg-white/20 text-primary' : 'bg-brand-surface-2 text-brand-muted'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <input
                type="search"
                aria-label="Filter incidents"
                placeholder="Filter incidents"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="ops-input w-full py-1.5 pl-8 pr-3 text-xs sm:w-56"
              />
              <svg
                className="w-3.5 h-3.5 text-brand-muted absolute left-2.5 top-1/2 -translate-y-1/2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <div className="flex items-center rounded-control border border-brand-border bg-brand-surface p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="List view"
                aria-pressed={viewMode === 'table'}
                className={`flex h-9 w-9 items-center justify-center rounded-control ${
                  viewMode === 'table' ? 'bg-brand-surface-2 text-primary' : 'text-brand-muted hover:text-primary'
                }`}
                title="List view"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`flex h-9 w-9 items-center justify-center rounded-control ${
                  viewMode === 'grid' ? 'bg-brand-surface-2 text-primary' : 'text-brand-muted hover:text-primary'
                }`}
                title="Grid view"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Content View */}
        {sorted.length === 0 ? (
          <div className="ops-card p-12 text-center" role="status">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-brand-border bg-brand-base text-brand-accent">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="mb-1 text-base font-medium text-primary">
              No matching incidents found
            </h3>
            <p className="text-xs text-brand-muted max-w-sm mx-auto mb-5">
              {tableSearch
                ? `No incidents matched query "${tableSearch}". Try clearing your search.`
                : "You're all clear. No incidents currently match this filter criteria."}
            </p>
            {tableSearch ? (
              <button
                onClick={() => setTableSearch('')}
                className="btn-secondary text-xs"
              >
                Clear search filter
              </button>
            ) : (
              <Link href="/incidents/new" className="btn-primary text-xs">
                Create incident
              </Link>
            )}
          </div>
        ) : viewMode === 'table' ? (
          <div className="space-y-2">
            {sorted.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} variant="row" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sorted.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} variant="card" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

