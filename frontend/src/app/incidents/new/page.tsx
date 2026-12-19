import type { Metadata } from 'next';
import Link from 'next/link';
import CreateIncidentForm from '@/components/incidents/CreateIncidentForm';

export const metadata: Metadata = {
  title: 'Create Incident — OPSMIND',
};

export default function NewIncidentPage() {
  return (
    <div className="max-w-2xl mx-auto">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-control px-2 text-sm text-brand-secondary transition-colors hover:bg-brand-surface-2 hover:text-primary"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Dashboard
        </Link>
      </nav>

      {/* Page header */}
      <header className="mb-8">
        <h1 className="mb-1 text-2xl font-medium text-primary">Create incident</h1>
        <p className="text-sm text-brand-secondary">
          Provide the details needed to begin an AI-assisted investigation.
        </p>
      </header>

      {/* Form card */}
      <div className="ops-card p-5 sm:p-6">
        <CreateIncidentForm />
      </div>
    </div>
  );
}
