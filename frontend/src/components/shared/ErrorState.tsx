interface ErrorStateProps {
  message: string;
  statusCode?: number;
  onRetry?: () => void;
  fullPage?: boolean;
}

export default function ErrorState({ message, statusCode, onRetry, fullPage = false }: ErrorStateProps) {
  return (
    <section className={`${fullPage ? 'flex min-h-[60vh] items-center justify-center py-12' : 'my-4'} rounded-panel border border-severity-p1/40 bg-brand-surface p-6`} role="alert" aria-live="assertive">
      <div className="mx-auto max-w-xl">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-control border border-severity-p1/40 text-severity-p1" aria-hidden="true">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M4.93 19h14.14a2 2 0 001.73-3L13.73 4a2 2 0 00-3.46 0L3.2 16a2 2 0 001.73 3Z" /></svg>
          </span>
          <div>
            <h2 className="text-base font-medium text-primary">Unable to load this incident</h2>
            {statusCode && <p className="font-mono text-xs tabular-nums text-brand-muted">Status {statusCode}</p>}
          </div>
        </div>
        <p className="text-sm leading-relaxed text-brand-secondary">{message}</p>
        {onRetry && <button type="button" onClick={onRetry} className="btn-secondary mt-4 text-sm">Retry</button>}
      </div>
    </section>
  );
}
