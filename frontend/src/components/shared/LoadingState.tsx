interface LoadingStateProps {
  variant?: 'skeleton' | 'spinner';
  shape?: 'card' | 'list' | 'page' | 'panel';
  label?: string;
}

function SkeletonCard() {
  return <div className="ops-card space-y-3 p-4" aria-hidden="true"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-3 w-1/2" /><div className="skeleton h-3 w-2/3" /></div>;
}

function SkeletonList() {
  return <div className="space-y-2" aria-hidden="true">{[1, 2, 3].map((item) => <div key={item} className="ops-card flex items-center gap-4 p-4"><div className="skeleton h-3 w-3 shrink-0 rounded-full" /><div className="flex-1 space-y-2"><div className="skeleton h-4 w-2/3" /><div className="skeleton h-3 w-1/3" /></div><div className="skeleton h-6 w-16" /></div>)}</div>;
}

function SkeletonPage() {
  return <div className="space-y-6" aria-hidden="true"><div className="ops-card space-y-3 p-6"><div className="skeleton h-6 w-1/3" /><div className="skeleton h-4 w-1/2" /></div><div className="grid gap-4 lg:grid-cols-3"><div className="space-y-4 lg:col-span-2"><SkeletonCard /><SkeletonCard /></div><SkeletonCard /></div></div>;
}

function SkeletonPanel() {
  return <div className="ops-card space-y-3 p-4" aria-hidden="true"><div className="skeleton h-4 w-1/2" /><div className="skeleton h-3 w-3/4" /><div className="skeleton h-3 w-2/3" /></div>;
}

function Spinner({ label }: { label?: string }) {
  return <div className="flex flex-col items-center justify-center gap-3 py-10"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-border border-t-brand-accent" aria-hidden="true" />{label && <p className="text-sm text-brand-secondary">{label}</p>}</div>;
}

export default function LoadingState({ variant = 'skeleton', shape = 'card', label }: LoadingStateProps) {
  const ariaLabel = label ?? 'Loading';
  if (variant === 'spinner') return <div role="status" aria-label={ariaLabel}><Spinner label={label} /><span className="sr-only">{ariaLabel}</span></div>;

  const skeleton = shape === 'list' ? <SkeletonList /> : shape === 'page' ? <SkeletonPage /> : shape === 'panel' ? <SkeletonPanel /> : <SkeletonCard />;
  return <div role="status" aria-label={ariaLabel}>{skeleton}<span className="sr-only">{ariaLabel}</span></div>;
}
