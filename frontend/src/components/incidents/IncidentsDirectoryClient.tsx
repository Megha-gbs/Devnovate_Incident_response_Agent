'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useIncidents } from '@/hooks/useIncidents';
import IncidentCard from './IncidentCard';
import type { Severity } from '@/types';

export default function IncidentsDirectoryClient() {
  const { incidents, loading, error, retry } = useIncidents();
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'active' | 'resolved'>('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  if (loading) return <div className="space-y-3" role="status" aria-label="Loading incidents">{[1, 2, 3].map((item) => <div key={item} className="ops-card h-20" />)}</div>;
  if (error) return <section className="ops-card mx-auto my-12 max-w-lg space-y-4 p-8 text-center" role="alert"><h1 className="text-lg font-medium text-primary">Unable to load incidents</h1><p className="text-sm text-brand-secondary">{error.message}</p><button onClick={retry} className="btn-primary text-sm">Retry</button></section>;

  const services = Array.from(new Set(incidents.map((incident) => incident.service))).sort();
  const filtered = incidents.filter((incident) => {
    if (severityFilter !== 'ALL' && incident.severity !== severityFilter) return false;
    const resolved = incident.status === 'resolved' || incident.lifecycleStatus?.toUpperCase() === 'RESOLVED';
    if (statusFilter === 'active' && resolved) return false;
    if (statusFilter === 'resolved' && !resolved) return false;
    if (serviceFilter !== 'ALL' && incident.service !== serviceFilter) return false;
    const query = search.trim().toLowerCase();
    return !query || [incident.id, incident.title, incident.service, incident.symptoms].some((value) => value.toLowerCase().includes(query));
  });

  const resetFilters = () => {
    setSeverityFilter('ALL');
    setStatusFilter('ALL');
    setServiceFilter('ALL');
    setSearch('');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-brand-border pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-1 text-xs text-brand-muted">Workspace</p>
          <h1 className="text-2xl font-medium text-primary">Incident directory</h1>
          <p className="mt-1 text-sm text-brand-secondary">Browse active and resolved incidents in this workspace.</p>
        </div>
        <Link href="/incidents/new" className="btn-primary self-start text-sm sm:self-auto">New incident</Link>
      </header>

      <section className="ops-card space-y-3 p-4" aria-label="Incident filters">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_180px]">
          <input type="search" placeholder="Search ID, title, service, or symptoms" value={search} onChange={(event) => setSearch(event.target.value)} className="ops-input text-sm" aria-label="Search incidents" />
          <select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)} className="ops-input text-sm" aria-label="Filter by service">
            <option value="ALL">All services</option>
            {services.map((service) => <option key={service} value={service}>{service}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="ops-input text-sm" aria-label="Filter by status">
            <option value="ALL">All statuses</option>
            <option value="active">Open</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-brand-border pt-3">
          <span className="mr-1 text-xs text-brand-muted">Severity</span>
          {(['ALL', 'P1', 'P2', 'P3', 'P4'] as const).map((severity) => (
            <button key={severity} type="button" onClick={() => setSeverityFilter(severity)} aria-pressed={severityFilter === severity} className={`min-h-9 rounded-control border px-3 font-mono text-xs transition-colors ${severityFilter === severity ? 'border-brand-accent bg-brand-accent-muted text-brand-accent' : 'border-brand-border bg-brand-surface-2 text-brand-secondary hover:text-primary'}`}>
              {severity === 'ALL' ? 'All priorities' : severity}
            </button>
          ))}
          {(severityFilter !== 'ALL' || statusFilter !== 'ALL' || serviceFilter !== 'ALL' || search) && <button type="button" onClick={resetFilters} className="ml-auto min-h-9 rounded-control px-3 text-sm text-brand-secondary hover:bg-brand-surface-2 hover:text-primary">Reset filters</button>}
        </div>
      </section>

      <div className="space-y-3">
        <p className="px-1 text-xs tabular-nums text-brand-muted">Showing {filtered.length} of {incidents.length} incidents</p>
        {filtered.length ? filtered.map((incident) => <IncidentCard key={incident.id} incident={incident} variant="row" />) : (
          <section className="ops-card p-8 text-center" role="status">
            <h2 className="text-base font-medium text-primary">No incidents match these filters</h2>
            <p className="mt-2 text-sm text-brand-secondary">Clear one or more filters to see other incidents.</p>
            <button type="button" onClick={resetFilters} className="btn-secondary mt-4 text-sm">Clear filters</button>
          </section>
        )}
      </div>
    </div>
  );
}
