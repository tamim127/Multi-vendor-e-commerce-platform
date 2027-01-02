'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search, X, ArrowRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SearchBarProps extends React.FormHTMLAttributes<HTMLFormElement> {
  placeholder?: string;
  initialQuery?: string;
  onSearchSubmit?: (query: string) => void;
  onQueryChange?: (query: string) => void;
  isLoading?: boolean;
  expanded?: boolean;
  compact?: boolean;
  /** Show live product matches under the field. */
  suggestions?: boolean;
}

interface Suggestion {
  id: string;
  slug: string;
  title: { en: string };
  brand?: { name: string };
}

function useSuggestions(query: string, enabled: boolean): { items: Suggestion[]; loading: boolean } {
  const [items, setItems] = React.useState<Suggestion[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const q = query.trim();
    if (!enabled || q.length < 2) {
      setItems([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/catalog/products?limit=6&q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        const json = res.ok ? await res.json() : null;
        setItems(Array.isArray(json?.data) ? json.data : []);
        setLoading(false);
      } catch {
        // Suggestions are optional; submitting the form still works.
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled]);

  return { items, loading };
}

export function SearchBar({
  placeholder = 'Search products, brands and stores...',
  initialQuery = '',
  onSearchSubmit,
  onQueryChange,
  isLoading = false,
  expanded = false,
  compact = false,
  suggestions = false,
  className,
  ...props
}: SearchBarProps): React.JSX.Element {
  const [query, setQuery] = React.useState(initialQuery);
  const [open, setOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const { items, loading } = useSuggestions(query, suggestions && open);

  React.useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Ctrl/Cmd+K focuses the main search field.
  React.useEffect(() => {
    if (compact) return;
    const onKey = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [compact]);

  const update = (value: string): void => {
    setQuery(value);
    onQueryChange?.(value);
  };

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!query.trim()) return;
    setOpen(false);
    onSearchSubmit?.(query.trim());
  };

  const showPanel = suggestions && open && query.trim().length >= 2;

  return (
    <form
      role="search"
      aria-label="Marketplace search"
      onSubmit={submit}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
      className={cn('relative flex w-full items-center', expanded ? 'max-w-3xl' : 'max-w-2xl', className)}
      {...props}
    >
      <div
        className={cn(
          'flex w-full items-center rounded-full border border-border-subtle bg-surface-muted p-1 ps-4 transition-all duration-300',
          'focus-within:border-accent focus-within:bg-surface focus-within:shadow-lg focus-within:shadow-amber-500/10 focus-within:ring-4 focus-within:ring-accent/15',
          compact ? 'h-10' : 'h-12'
        )}
      >
        <Search className="size-4.5 shrink-0 text-fg-muted" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            update(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search query"
          autoComplete="off"
          spellCheck="false"
          className="w-full min-w-0 bg-transparent px-3 text-sm text-fg-primary outline-none placeholder:text-fg-muted focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              update('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search input"
            className="me-1 flex cursor-pointer items-center justify-center rounded-full p-1.5 text-fg-muted hover:bg-surface-muted hover:text-fg-primary"
          >
            <X className="size-4" />
          </button>
        ) : (
          !compact && (
            <kbd className="pointer-events-none me-2 hidden whitespace-nowrap rounded-full border border-border-subtle px-2 py-0.5 font-mono text-[10px] text-fg-muted xl:block">
              Ctrl K
            </kbd>
          )
        )}
        <button
          type="submit"
          disabled={isLoading}
          aria-label="Perform search"
          className={cn(
            'flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-(image:--gradient-gold) px-4 text-xs font-bold text-neutral-950 transition-all hover:brightness-105 active:scale-95',
            compact ? 'h-8' : 'h-10 px-5'
          )}
        >
          <span className="hidden sm:inline">Search</span>
          <ArrowRight className="size-4 sm:hidden rtl-mirror" />
        </button>
      </div>

      {showPanel && (
        <div
          data-lenis-prevent
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated p-2 shadow-(--shadow-lift) animate-in fade-in-0 slide-in-from-top-2"
        >
          {loading && items.length === 0 ? (
            <p className="flex items-center gap-2 px-3 py-4 text-sm text-fg-muted">
              <Loader2 className="size-4 animate-spin" /> Searching...
            </p>
          ) : items.length === 0 ? (
            <p className="px-3 py-4 text-sm text-fg-muted">No quick matches. Press Enter to search.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-fg-primary hover:bg-surface-muted focus-visible:bg-surface-muted"
                  >
                    <span className="truncate">{item.title.en}</span>
                    <span className="shrink-0 text-xs text-fg-muted">{item.brand?.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
