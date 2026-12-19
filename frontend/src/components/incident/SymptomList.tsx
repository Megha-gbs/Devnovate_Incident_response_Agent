'use client';

import { useState } from 'react';

interface SymptomListProps {
  symptoms: string;
  logs: string;
}

export default function SymptomList({ symptoms, logs }: SymptomListProps) {
  const [logsExpanded, setLogsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const symptomLines = symptoms.split('\n').map((line) => line.trim()).filter(Boolean);

  async function copyLogs() {
    try {
      await navigator.clipboard.writeText(logs);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-label="Observed evidence" className="ops-card mb-6 p-5">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-brand-accent" aria-hidden="true" />
            <h2 className="text-sm font-medium text-primary">Observed symptoms</h2>
            <span className="provenance-tag">Observed</span>
          </div>
          {symptomLines.length ? (
            <ul className="space-y-2">
              {symptomLines.map((line, index) => <li key={`${line}-${index}`} className="rounded-control border border-brand-border bg-brand-base p-3 text-sm leading-relaxed text-brand-secondary">{line}</li>)}
            </ul>
          ) : <p className="text-sm text-brand-muted">No symptoms recorded.</p>}
        </div>

        <div className="space-y-2 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-medium text-primary">Diagnostic logs</h2>
              <span className="provenance-tag">Observed</span>
            </div>
            {logs && <div className="flex gap-2">
              <button type="button" onClick={copyLogs} className="btn-secondary min-h-9 text-xs" aria-label="Copy logs">{copied ? 'Copied' : 'Copy logs'}</button>
              <button type="button" onClick={() => setLogsExpanded((expanded) => !expanded)} className="btn-secondary min-h-9 text-xs">{logsExpanded ? 'Collapse' : 'Expand'}</button>
            </div>}
          </div>
          {logs ? (
            <div className="overflow-hidden rounded-control border border-brand-border bg-brand-base">
              <pre className={`overflow-x-auto p-3 font-mono text-xs leading-relaxed text-brand-secondary ${logsExpanded ? 'max-h-[500px] overflow-y-auto' : 'max-h-36 overflow-y-hidden'}`} aria-label="Incident logs"><code>{logs}</code></pre>
              {!logsExpanded && logs.length > 600 && <button type="button" onClick={() => setLogsExpanded(true)} className="min-h-9 w-full border-t border-brand-border px-3 text-left text-xs text-brand-accent hover:bg-brand-surface-2">Show full log</button>}
            </div>
          ) : <p className="rounded-control border border-brand-border bg-brand-base p-3 text-sm text-brand-muted">No logs attached to this incident.</p>}
        </div>
      </div>
    </section>
  );
}
