'use client';

import { useEffect } from 'react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  onDismiss: () => void;
  duration?: number;
}

const statusColor = {
  success: 'border-status-resolved/40 text-status-resolved',
  error: 'border-severity-p1/40 text-severity-p1',
  info: 'border-brand-border-light text-brand-secondary',
};

export default function Toast({ message, type, onDismiss, duration = 5000 }: ToastProps) {
  useEffect(() => {
    if (duration === 0) return;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [duration, onDismiss]);

  return (
    <div role={type === 'error' ? 'alert' : 'status'} aria-live={type === 'error' ? 'assertive' : 'polite'} aria-atomic="true" className={`fixed inset-x-4 bottom-4 z-50 flex items-start gap-3 rounded-panel border bg-brand-surface px-4 py-3.5 sm:left-auto sm:right-6 sm:max-w-md ${statusColor[type]}`}>
      <span className="flex-1 text-sm leading-relaxed">{message}</span>
      <button type="button" onClick={onDismiss} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-brand-secondary hover:bg-brand-surface-2 hover:text-primary" aria-label="Dismiss notification">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </div>
  );
}
