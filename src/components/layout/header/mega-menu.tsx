'use client';

import * as React from 'react';
import Link from 'next/link';
import { LayoutGrid, ChevronDown, ArrowRight, Laptop, Shirt, Home, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MegaMenuCategory } from '@/types/navigation';
import { defaultMegaMenuCategories } from '@/config/navigation';
import { Container } from '@/components/layout/container/container';

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  laptop: Laptop,
  shirt: Shirt,
  home: Home,
  sparkles: Sparkles,
};

export interface MegaMenuProps {
  categories?: MegaMenuCategory[];
  className?: string;
}

/**
 * Category flyout. The panel spans the nearest positioned ancestor, so the
 * parent row should be `relative`.
 */
export function MegaMenu({
  categories = defaultMegaMenuCategories,
  className,
}: MegaMenuProps): React.JSX.Element {
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeId, setActiveId] = React.useState(categories[0]?.id ?? '');
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHover = React.useRef(false);

  const active = categories.find((c) => c.id === activeId) ?? categories[0];
  const close = (): void => setIsOpen(false);
  const cancelTimer = (): void => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  React.useEffect(() => cancelTimer, []);

  React.useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent): void => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [isOpen]);

  return (
    <div
      ref={rootRef}
      className={cn('inline-block', className)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isOpen) {
          e.preventDefault();
          close();
          triggerRef.current?.focus();
        }
      }}
      onMouseEnter={() => {
        cancelTimer();
        openedByHover.current = !isOpen;
        setIsOpen(true);
      }}
      onMouseLeave={() => {
        cancelTimer();
        timerRef.current = setTimeout(close, 200);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          // A click right after hover-open should not close the menu.
          setIsOpen((open) => (openedByHover.current ? true : !open));
          openedByHover.current = false;
        }}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Toggle all categories catalogue"
        className={cn(
          'inline-flex cursor-pointer select-none items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all',
          isOpen
            ? 'bg-accent text-accent-foreground'
            : 'bg-fg-primary text-fg-inverse hover:bg-accent hover:text-accent-foreground'
        )}
      >
        <LayoutGrid className="size-4" aria-hidden="true" />
        <span>All Categories</span>
        <ChevronDown
          className={cn('size-3.5 transition-transform duration-300', isOpen && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Catalogue categories"
          data-lenis-prevent
          className="absolute inset-x-0 top-full z-40 max-h-[75vh] overflow-y-auto border-y border-border-subtle bg-surface-elevated shadow-(--shadow-lift) animate-in fade-in-0 slide-in-from-top-2 duration-200"
        >
          <Container size="standard" className="py-6">
            <div className="grid min-h-72 grid-cols-12 gap-8">
              <div
                role="tablist"
                aria-label="Category tabs"
                aria-orientation="vertical"
                className="col-span-3 space-y-1 border-e border-border-subtle pe-4"
              >
                {categories.map((category) => {
                  const Icon = category.icon ? categoryIcons[category.icon] : null;
                  const isActive = category.id === active?.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      id={`tab-${category.id}`}
                      aria-selected={isActive}
                      aria-controls={`panel-${category.id}`}
                      onClick={() => setActiveId(category.id)}
                      onMouseEnter={() => setActiveId(category.id)}
                      onFocus={() => setActiveId(category.id)}
                      className={cn(
                        'flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-3 text-start text-sm font-semibold transition-all',
                        isActive
                          ? 'bg-accent/15 text-fg-primary'
                          : 'text-fg-secondary hover:bg-surface-muted'
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        {Icon && <Icon className={cn('size-4', isActive && 'text-primary')} />}
                        {category.label}
                      </span>
                      {category.badge && (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">
                          {category.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div
                id={`panel-${active?.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${active?.id}`}
                className="col-span-6 grid grid-cols-3 content-start gap-6"
              >
                {active?.columns.map((column) => (
                  <div key={column.id} className="space-y-3">
                    <h4 className="text-overline text-primary">{column.title}</h4>
                    <ul className="space-y-1">
                      {column.items.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            onClick={close}
                            className="block py-1 text-sm text-fg-secondary transition-all hover:translate-x-1 hover:text-fg-primary"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {active?.featured && (
                <div className="col-span-3 flex flex-col justify-between gap-4">
                  <Link
                    href={active.featured.href}
                    onClick={close}
                    className="group flex flex-1 flex-col justify-end gap-2 rounded-2xl border border-accent/30 bg-aurora bg-surface-muted p-5 transition-all hover:-translate-y-1 hover:shadow-(--shadow-lift)"
                  >
                    <span className="text-overline text-primary">Curated spotlight</span>
                    <span className="font-serif text-xl font-semibold leading-tight text-fg-primary">
                      {active.featured.title}
                    </span>
                    <span className="text-xs leading-relaxed text-fg-muted">
                      {active.featured.description}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                      {active.featured.ctaText}
                      <ArrowRight className="size-3 transition-transform group-hover:translate-x-1 rtl-mirror" />
                    </span>
                  </Link>
                  <Link
                    href={active.href}
                    onClick={close}
                    className="text-center text-xs font-semibold text-fg-muted underline underline-offset-4 hover:text-fg-primary"
                  >
                    View all in {active.label}
                  </Link>
                </div>
              )}
            </div>
          </Container>
        </div>
      )}
    </div>
  );
}
