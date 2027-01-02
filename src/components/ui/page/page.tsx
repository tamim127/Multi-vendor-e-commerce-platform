import * as React from 'react';
import Link from 'next/link';
import { ChevronRight, Inbox, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button/button';
import { Skeleton } from '@/components/ui/skeleton/skeleton';
import { AnimatedCounter } from '@/components/motion/animated-counter';

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }): React.JSX.Element {
  return (
    <nav aria-label="Breadcrumb" className={cn('text-xs text-fg-muted', className)}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3 rtl-mirror" aria-hidden="true" />}
            {item.href ? (
              <Link href={item.href} className="transition-colors hover:text-primary">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-fg-primary">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export interface PageHeaderProps {
  title: string;
  eyebrow?: string;
  description?: string;
  breadcrumbs?: Crumb[];
  actions?: React.ReactNode;
  className?: string;
}

/** The one page title block. Every page has exactly one. */
export function PageHeader({
  title,
  eyebrow,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps): React.JSX.Element {
  return (
    <div className={cn('flex flex-col gap-3 pb-6 md:pb-8', className)}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          {eyebrow && <span className="text-overline text-primary">{eyebrow}</span>}
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg-primary md:text-4xl">
            {title}
          </h1>
          {description && (
            <p className="max-w-2xl text-sm leading-relaxed text-fg-secondary">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  /** Buttons or links that move the user forward. */
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className,
}: EmptyStateProps): React.JSX.Element {
  return (
    <div className={cn('surface-card flex flex-col items-center gap-3 px-6 py-14 text-center', className)}>
      <div className="flex size-14 items-center justify-center rounded-2xl bg-accent/15 text-primary">
        <Icon className="size-7" />
      </div>
      <h2 className="text-lg font-semibold text-fg-primary">{title}</h2>
      {description && <p className="max-w-md text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this section. Please try again.',
  onRetry,
  className,
}: ErrorStateProps): React.JSX.Element {
  return (
    <div role="alert">
      <EmptyState
        className={className}
        icon={TriangleAlert}
        title={title}
        description={description}
        action={onRetry && <Button onClick={onRetry}>Try again</Button>}
      />
    </div>
  );
}

export interface StatCardProps {
  label: string;
  value: number;
  format?: (value: number) => string;
  icon?: React.ComponentType<{ className?: string }>;
  hint?: string;
  className?: string;
}

/** KPI tile for dashboards. */
export function StatCard({
  label,
  value,
  format,
  icon: Icon,
  hint,
  className,
}: StatCardProps): React.JSX.Element {
  return (
    <div className={cn('surface-card p-5 transition-shadow hover:shadow-lg', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-fg-muted">{label}</span>
        {Icon && <Icon className="size-4.5 text-primary" />}
      </div>
      <AnimatedCounter
        value={value}
        format={format}
        className="mt-2 block text-3xl font-bold tabular-nums text-fg-primary"
      />
      {hint && <span className="mt-1 block text-xs text-fg-muted">{hint}</span>}
    </div>
  );
}

export function SkeletonTable({ rows = 6 }: { rows?: number }): React.JSX.Element {
  return (
    <div className="surface-card space-y-3 p-4" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function SkeletonPage(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8" role="status">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5] w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
