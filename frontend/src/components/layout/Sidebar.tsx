'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isMockMode } from '@/lib/api/client';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const navItems = [
  {
    label: 'Dashboard',
    href: '/',
    exactMatch: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.75" y="3.75" width="7" height="7" rx="1.25" />
        <rect x="13.25" y="3.75" width="7" height="7" rx="1.25" />
        <rect x="3.75" y="13.25" width="7" height="7" rx="1.25" />
        <rect x="13.25" y="13.25" width="7" height="7" rx="1.25" />
      </svg>
    ),
  },
  {
    label: 'Incidents',
    href: '/incidents',
    exactMatch: false,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3.5 2.8 19.2a1 1 0 0 0 .86 1.5h16.68a1 1 0 0 0 .86-1.5L12 3.5Z" />
        <path d="M12 9v4.5m0 3h.01" />
      </svg>
    ),
  },
];

function BrandGlyph() {
  return (
    <svg className="h-7 w-7 text-brand-accent" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M14 2.75 25.25 14 14 25.25 2.75 14 14 2.75Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8.5 14h11M14 8.5v11" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const [mockMode, setMockMode] = useState(true);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncMode = () => setMockMode(isMockMode());
    syncMode();
    window.addEventListener('opsmind:mode_changed', syncMode);
    return () => window.removeEventListener('opsmind:mode_changed', syncMode);
  }, []);

  useEffect(() => {
    if (!open) return;
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const firstControl = drawerRef.current?.querySelector<HTMLElement>('a[href], button:not(:disabled):not([tabindex="-1"])');
    firstControl?.focus();
    return () => {
      if (returnFocus?.isConnected) returnFocus.focus();
    };
  }, [open]);

  function handleDrawerKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !drawerRef.current) return;
    const controls = Array.from(drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled):not([tabindex="-1"])'));
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const sidebarContent = (
    <aside
      className="flex h-full w-[248px] shrink-0 flex-col border-r border-brand-border bg-brand-base"
      aria-label="Main navigation"
    >
      <Link href="/" onClick={onClose} className="flex h-16 items-center gap-3 border-b border-brand-border px-5">
        <BrandGlyph />
        <span className="font-mono text-[15px] font-medium tracking-[0.01em] text-primary">
          OPSMIND
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 py-6" aria-label="Primary navigation">
        <p className="mb-2 px-3 text-xs text-secondary">Workspace</p>
        <div className="space-y-1">
          {navItems.map((item) => {
            const active = item.exactMatch
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith('/incidents');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
                className={`flex h-9 items-center gap-3 rounded-control border px-3 text-sm transition-colors duration-150 ease-ops ${
                  active
                    ? 'border-brand-accent/30 bg-brand-accent-muted text-primary'
                    : 'border-transparent text-secondary hover:border-brand-border hover:bg-brand-surface-2 hover:text-primary'
                }`}
              >
                <span className={`h-4 w-4 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-current [&_svg]:stroke-[1.5] ${active ? 'text-brand-accent' : 'text-brand-muted'}`}>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="mx-3 mb-4 rounded-control border border-brand-border bg-brand-surface px-3 py-3">
        <p className="text-xs text-brand-muted">Data source</p>
        <p className="mt-1 font-mono text-xs text-secondary">{mockMode ? 'Demo data' : 'API mode'}</p>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex">{sidebarContent}</div>
      {open && (
        <div id="mobile-navigation" ref={drawerRef} onKeyDown={handleDrawerKeyDown} className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation drawer">
          <button
            type="button"
            className="absolute inset-0 bg-black/70"
            onClick={onClose}
            aria-label="Close navigation"
            tabIndex={-1}
          />
          <div className="relative z-10 h-full w-fit">
            {sidebarContent}
            <button
              type="button"
              onClick={onClose}
              className="absolute right-2 top-3 flex h-10 w-10 items-center justify-center rounded-control border border-brand-border bg-brand-surface-2 text-secondary hover:text-primary"
              aria-label="Close navigation"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
