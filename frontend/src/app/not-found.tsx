import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center py-8">
      <section className="ops-card w-full max-w-xl p-6 sm:p-8" aria-labelledby="not-found-title">
        <p className="font-mono text-xs tabular-nums text-brand-muted">404 · Not found</p>
        <h1 id="not-found-title" className="mt-3 text-2xl font-medium text-primary">This page is unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-secondary">The requested incident or workspace page could not be found.</p>
        <Link href="/" className="btn-primary mt-6">Return to incident queue</Link>
      </section>
    </div>
  );
}
