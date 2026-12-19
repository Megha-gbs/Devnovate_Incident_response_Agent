'use client';

import { useState, useId } from 'react';
import { useRouter } from 'next/navigation';
import { createIncident } from '@/lib/api/incidents';
import { ApiError } from '@/types';
import type { Severity } from '@/types';

interface FormFields {
  title: string;
  service: string;
  severity: Severity | '';
  symptoms: string;
  logs: string;
  timestamp: string;
}

interface FormErrors {
  title?: string;
  service?: string;
  severity?: string;
  symptoms?: string;
  logs?: string;
}

function nowLocalDatetime(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

const commonServices = [
  'Payment API',
  'Database Cluster',
  'Auth Service',
  'Redis Cache',
  'Checkout Gateway',
  'Ingestion Pipeline',
];

const incidentTemplates = [
  {
    name: 'Payment 502 cascade',
    title: 'Payment API returning 502 Bad Gateway',
    service: 'Payment API',
    severity: 'P1' as Severity,
    symptoms: '502 Bad Gateway on /v1/charges\nLatency increased from 80ms to >5000ms\nDB connection pool at 98% utilization',
    logs: `[2024-01-15T17:18:02Z] ERROR payment-service: upstream connect error - db connection pool exhausted
[2024-01-15T17:18:05Z] WARN  payment-service: response time 5234ms exceeds SLA threshold (200ms)
[2024-01-15T17:18:08Z] CRITICAL payment-service: circuit breaker OPEN (50% failure threshold)`,
  },
  {
    name: 'Database replica lag spike',
    title: 'Read replica lag exceeding 45 seconds',
    service: 'Database Cluster',
    severity: 'P2' as Severity,
    symptoms: 'Replication lag monitor alerting > 30s\nRead endpoints returning stale user balances\nWrite replication buffer saturated',
    logs: `[2024-01-15T16:52:14Z] WARN db-replica-01: replication lag 31.4s (threshold: 30s)
[2024-01-15T16:56:01Z] ERROR db-replica-01: replication lag 45.2s - high write burst`,
  },
];

export default function CreateIncidentForm() {
  const router = useRouter();
  const id = useId();

  const [fields, setFields] = useState<FormFields>({
    title: '',
    service: '',
    severity: '',
    symptoms: '',
    logs: '',
    timestamp: nowLocalDatetime(),
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  function applyTemplate(tpl: typeof incidentTemplates[0]) {
    setFields({
      title: tpl.title,
      service: tpl.service,
      severity: tpl.severity,
      symptoms: tpl.symptoms,
      logs: tpl.logs,
      timestamp: nowLocalDatetime(),
    });
    setErrors({});
  }

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!fields.title.trim()) e.title = 'Incident title is required.';
    if (!fields.service.trim()) e.service = 'Service is required.';
    if (!fields.severity) e.severity = 'Severity is required.';
    if (!fields.symptoms.trim()) e.symptoms = 'At least one symptom is required.';
    if (!fields.logs.trim()) e.logs = 'Log content is required.';
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError(null);

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      const firstKey = Object.keys(errs)[0];
      document.getElementById(`${id}-${firstKey}`)?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const incident = await createIncident({
        title: fields.title.trim(),
        service: fields.service.trim(),
        severity: fields.severity as Severity,
        symptoms: fields.symptoms.trim(),
        logs: fields.logs.trim(),
        timestamp: new Date(fields.timestamp).toISOString(),
      });
      router.push(`/incidents/${incident.id}`);
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : 'Unable to create incident. Verify the service is accessible.',
      );
      setSubmitting(false);
    }
  }

  const severityOptions: { value: Severity; label: string; desc: string; color: string }[] = [
    { value: 'P1', label: 'P1 · Critical', desc: 'Total outage or catastrophic degradation', color: 'border-severity-p1 text-severity-p1 bg-brand-base' },
    { value: 'P2', label: 'P2 · High', desc: 'Major feature unavailable or degraded', color: 'border-severity-p2 text-severity-p2 bg-brand-base' },
    { value: 'P3', label: 'P3 · Medium', desc: 'Moderate impact with available workaround', color: 'border-severity-p3 text-severity-p3 bg-brand-base' },
    { value: 'P4', label: 'P4 · Low', desc: 'Minor issue or non-critical anomaly', color: 'border-brand-border text-brand-secondary bg-brand-base' },
  ];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6" aria-label="Create incident form">
      {/* Template Quick Loader */}
      <div className="p-3.5 rounded-lg bg-brand-base border border-brand-border flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-brand-muted tracking-normal">
            Example scenarios
          </span>
          <span className="text-xs text-brand-secondary">Optional synthetic examples</span>
        </div>
        <div className="flex items-center gap-2">
          {incidentTemplates.map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => applyTemplate(t)}
              className="min-h-9 rounded-control border border-brand-border bg-brand-surface-2 px-3 py-1.5 text-xs text-brand-secondary transition-colors hover:text-primary"
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* API error banner */}
      {apiError && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-3 rounded-control border border-severity-p1/40 bg-brand-base p-4 text-sm text-severity-p1"
        >
          <svg className="w-5 h-5 flex-shrink-0 mt-0.5 text-severity-p1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <div className="flex-1">
            <p className="font-medium text-severity-p1">Incident creation failed</p>
            <p className="text-xs text-severity-p1 mt-0.5">{apiError}</p>
          </div>
          <button
            type="button"
            onClick={() => setApiError(null)}
            className="text-severity-p1 hover:text-primary p-1"
            aria-label="Dismiss error"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </div>
      )}

      {/* Incident Title */}
      <div>
        <label htmlFor={`${id}-title`} className="block text-xs font-medium tracking-normal text-brand-secondary mb-1.5">
          Incident title <span className="text-severity-p1" aria-label="required">*</span>
        </label>
        <input
          id={`${id}-title`}
          type="text"
          placeholder="e.g. Payment API returning 502"
          value={fields.title}
          onChange={(e) => {
            setFields((f) => ({ ...f, title: e.target.value }));
            if (errors.title) setErrors((er) => ({ ...er, title: undefined }));
          }}
          className={`ops-input text-sm ${errors.title ? 'ops-input-error' : ''}`}
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? `${id}-title-error` : `${id}-title-hint`}
        />
        <div className="flex items-center justify-between mt-1 text-[11px] text-brand-muted">
          <span id={`${id}-title-hint`}>Succinct, actionable title describing the observed failure</span>
          <span>{fields.title.length}/100</span>
        </div>
        {errors.title && (
          <p id={`${id}-title-error`} className="mt-1 text-xs text-severity-p1 font-medium" role="alert">
            {errors.title}
          </p>
        )}
      </div>

      {/* Service & Severity 2-column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Service */}
        <div>
          <label htmlFor={`${id}-service`} className="block text-xs font-medium tracking-normal text-brand-secondary mb-1.5">
            Affected service <span className="text-severity-p1" aria-label="required">*</span>
          </label>
          <input
            id={`${id}-service`}
            type="text"
            placeholder="e.g. Payment API"
            value={fields.service}
            onChange={(e) => {
              setFields((f) => ({ ...f, service: e.target.value }));
              if (errors.service) setErrors((er) => ({ ...er, service: undefined }));
            }}
            className={`ops-input text-sm ${errors.service ? 'ops-input-error' : ''}`}
            aria-invalid={!!errors.service}
            aria-describedby={errors.service ? `${id}-service-error` : undefined}
          />
          {/* Quick Service Suggestions */}
          <div className="flex items-center gap-1.5 flex-wrap mt-2">
            {commonServices.slice(0, 4).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setFields((f) => ({ ...f, service: s }));
                  if (errors.service) setErrors((er) => ({ ...er, service: undefined }));
                }}
                className="text-[10px] font-mono text-brand-muted hover:text-primary bg-brand-surface px-2 py-0.5 rounded border border-brand-border"
              >
                {s}
              </button>
            ))}
          </div>
          {errors.service && (
            <p id={`${id}-service-error`} className="mt-1 text-xs text-severity-p1 font-medium" role="alert">
              {errors.service}
            </p>
          )}
        </div>

        {/* Severity */}
        <div>
          <label htmlFor={`${id}-severity`} className="block text-xs font-medium tracking-normal text-brand-secondary mb-1.5">
            Severity level <span className="text-severity-p1" aria-label="required">*</span>
          </label>
          <select
            id={`${id}-severity`}
            value={fields.severity}
            onChange={(e) => {
              setFields((f) => ({ ...f, severity: e.target.value as Severity }));
              if (errors.severity) setErrors((er) => ({ ...er, severity: undefined }));
            }}
            className={`ops-input text-sm bg-brand-surface-2 ${errors.severity ? 'ops-input-error' : ''}`}
            aria-invalid={!!errors.severity}
            aria-describedby={errors.severity ? `${id}-severity-error` : undefined}
          >
            <option value="" disabled>Select severity tier…</option>
            {severityOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} — {opt.desc}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-brand-muted">
            Determines notification fan-out and AI investigation prioritization
          </p>
          {errors.severity && (
            <p id={`${id}-severity-error`} className="mt-1 text-xs text-severity-p1 font-medium" role="alert">
              {errors.severity}
            </p>
          )}
        </div>
      </div>

      {/* Symptoms */}
      <div>
        <label htmlFor={`${id}-symptoms`} className="block text-xs font-medium tracking-normal text-brand-secondary mb-1.5">
          Observable symptoms <span className="text-severity-p1" aria-label="required">*</span>
        </label>
        <textarea
          id={`${id}-symptoms`}
          rows={4}
          placeholder="Describe observed errors, latency changes, affected functions, or resource saturation."
          value={fields.symptoms}
          onChange={(e) => {
            setFields((f) => ({ ...f, symptoms: e.target.value }));
            if (errors.symptoms) setErrors((er) => ({ ...er, symptoms: undefined }));
          }}
          className={`ops-input text-xs font-mono resize-y ${errors.symptoms ? 'ops-input-error' : ''}`}
          aria-invalid={!!errors.symptoms}
          aria-describedby={errors.symptoms ? `${id}-symptoms-error` : `${id}-symptoms-hint`}
        />
        <p id={`${id}-symptoms-hint`} className="mt-1 text-[11px] text-brand-muted">
          Record symptoms that can be verified from logs, metrics, or operator reports.
        </p>
        {errors.symptoms && (
          <p id={`${id}-symptoms-error`} className="mt-1 text-xs text-severity-p1 font-medium" role="alert">
            {errors.symptoms}
          </p>
        )}
      </div>

      {/* Developer Terminal-Style Logs */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor={`${id}-logs`} className="text-xs font-medium tracking-normal text-brand-secondary">
            Diagnostic logs and trace data <span className="text-severity-p1" aria-label="required">*</span>
          </label>
          <span className="text-[11px] font-mono text-brand-muted">
            {fields.logs ? `${fields.logs.split('\n').length} lines` : '0 lines'}
          </span>
        </div>

        <div className="terminal-box overflow-hidden">
          <textarea
            id={`${id}-logs`}
            rows={7}
            placeholder="Paste relevant service logs or trace output here."
            value={fields.logs}
            onChange={(e) => {
              setFields((f) => ({ ...f, logs: e.target.value }));
              if (errors.logs) setErrors((er) => ({ ...er, logs: undefined }));
            }}
            className={`w-full resize-y bg-brand-base p-3.5 font-mono text-xs leading-relaxed text-primary ${
              errors.logs ? 'border-b border-severity-p1' : ''
            }`}
            aria-invalid={!!errors.logs}
            aria-describedby={errors.logs ? `${id}-logs-error` : undefined}
            maxLength={50000}
          />
          <div className="flex justify-between border-t border-brand-border px-3 py-2 text-xs text-brand-muted">
            <span>Log input</span>
            <span className="font-mono tabular-nums">{fields.logs.length.toLocaleString()} characters</span>
          </div>
        </div>
        {errors.logs && (
          <p id={`${id}-logs-error`} className="mt-1 text-xs text-severity-p1 font-medium" role="alert">
            {errors.logs}
          </p>
        )}
      </div>

      {/* Timestamp */}
      <div className="p-3.5 rounded-lg bg-brand-base border border-brand-border flex items-center justify-between gap-4 flex-wrap">
        <div>
          <label htmlFor={`${id}-timestamp`} className="block text-xs font-medium tracking-normal text-brand-secondary mb-0.5">
            Initial detection time
          </label>
          <span className="text-[11px] text-brand-muted">
            Defaults to current local time; adjust if backfilling
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            id={`${id}-timestamp`}
            type="datetime-local"
            value={fields.timestamp}
            onChange={(e) => setFields((f) => ({ ...f, timestamp: e.target.value }))}
            className="ops-input text-xs w-auto font-mono py-1.5"
          />
          <button
            type="button"
            onClick={() => setFields((f) => ({ ...f, timestamp: nowLocalDatetime() }))}
            className="btn-secondary text-xs"
          >
            Now
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-brand-border">
        <button
          type="button"
          onClick={() => router.back()}
          className="btn-secondary text-xs"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary text-xs font-medium px-5 py-2.5"
          aria-busy={submitting}
        >
          {submitting ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
              Initiating Investigation…
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Create incident and start investigation
            </>
          )}
        </button>
      </div>
    </form>
  );
}

