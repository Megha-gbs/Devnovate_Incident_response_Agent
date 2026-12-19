'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { isMockMode, setMockMode } from '@/lib/api/client';
import { useIncidents } from '@/hooks/useIncidents';

interface TopBarProps {
  onMenuToggle: () => void;
  menuExpanded: boolean;
}

function getPageTitle(pathname: string): string {
  if (pathname === '/') return 'Dashboard';
  if (pathname === '/incidents') return 'Incidents';
  if (pathname === '/incidents/new') return 'New incident';
  if (pathname.startsWith('/incidents/')) return `Incident ${pathname.split('/')[2]}`;
  return 'Incident intelligence';
}

export default function TopBar({ onMenuToggle, menuExpanded }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { incidents } = useIncidents();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mockMode, setMockModeState] = useState(true);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncMode = () => setMockModeState(isMockMode());
    syncMode();
    window.addEventListener('opsmind:mode_changed', syncMode);
    return () => window.removeEventListener('opsmind:mode_changed', syncMode);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        requestAnimationFrame(() => searchInput.current?.focus());
      }
      if (event.key === 'Escape') setSearchOpen(false);
    }
    function handlePointerDown(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const results = normalizedQuery
    ? incidents.filter((incident) =>
        [incident.title, incident.id, incident.service]
          .some((value) => value.toLowerCase().includes(normalizedQuery)),
      ).slice(0, 8)
    : [];

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center border-b border-brand-border bg-brand-base px-3 sm:px-5">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onMenuToggle}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-secondary hover:bg-brand-surface-2 hover:text-primary lg:hidden"
            aria-label="Open navigation"
            aria-controls={menuExpanded ? 'mobile-navigation' : undefined}
            aria-expanded={menuExpanded}
          >
            <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-primary">{getPageTitle(pathname)}</p>
            <p className="hidden truncate text-xs text-brand-muted sm:block">OPSMIND incident workspace</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="relative" ref={searchRef}>
            <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path strokeLinecap="round" d="m16 16 4.5 4.5" />
            </svg>
            <input
              ref={searchInput}
              type="search"
              placeholder="Search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              aria-label="Search incidents"
              aria-controls={searchOpen && normalizedQuery ? 'incident-search-results' : undefined}
              className="h-10 w-[104px] rounded-control border border-brand-border bg-brand-surface-2 pl-9 pr-2 text-sm text-primary placeholder:text-brand-muted focus:border-brand-border-light sm:w-48 sm:pr-14"
            />
            {!query && (
              <kbd className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-tag border border-brand-border bg-brand-surface px-1.5 py-0.5 font-mono text-[10px] text-brand-muted sm:inline">
                Ctrl / ⌘ K
              </kbd>
            )}
            {searchOpen && normalizedQuery && (
              <div
                id="incident-search-results"
                role="region"
                aria-label="Incident search results"
                className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-1.5rem))] rounded-card border border-brand-border bg-brand-surface p-2"
              >
                <p role="status" aria-live="polite" className="border-b border-brand-border px-2 py-2 text-xs text-secondary">
                  {results.length} matching {results.length === 1 ? 'incident' : 'incidents'}
                </p>
                {results.length ? (
                  <ul className="max-h-80 overflow-y-auto py-1">
                    {results.map((incident) => (
                      <li key={incident.id}>
                        <button
                          type="button"
                          onClick={() => {
                            router.push(`/incidents/${incident.id}`);
                            setSearchOpen(false);
                            setQuery('');
                          }}
                          className="flex min-h-11 w-full items-start gap-3 rounded-control px-2 py-2 text-left hover:bg-brand-surface-2"
                        >
                          <span className="font-mono text-xs text-brand-accent">{incident.id}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm text-primary">{incident.title}</span>
                            <span className="block truncate text-xs text-brand-muted">{incident.service} · {incident.severity} · {incident.status}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-2 py-4 text-sm text-secondary">No incidents match this search.</p>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMockMode(!mockMode)}
            className="flex h-10 min-w-[56px] items-center justify-center rounded-control border border-brand-border px-2.5 text-xs text-secondary hover:bg-brand-surface-2 hover:text-primary sm:px-3"
            aria-label={`Switch to ${mockMode ? 'API' : 'demo'} mode`}
            title={`Current source: ${mockMode ? 'demo data' : 'API'}`}
          >
            <span>{mockMode ? 'Demo' : 'API'}</span>
          </button>

          <Link href="/incidents/new" className="btn-primary h-10 w-10 px-0 sm:w-auto sm:px-3" aria-label="Create incident">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path strokeLinecap="round" d="M12 5v14m7-7H5" />
            </svg>
            <span className="hidden sm:inline">New incident</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
