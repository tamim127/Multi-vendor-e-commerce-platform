'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Info, Search } from 'lucide-react';
import { Badge, type BadgeVariant } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { ErrorState, SkeletonTable } from '@/components/ui/page/page';
import { toast } from '@/components/ui/toast/toast-store';
import { formatMoneyMinor } from '@/domains/catalog/utils/money';
import type { Money } from '@/domains/catalog/types/pricing';
import { cn } from '@/lib/utils';
import { errorMessage, type Query } from './api';

export function money(value: Money | number | null | undefined, currency = 'USD'): string {
  if (value === null || value === undefined) return '-';
  const m = typeof value === 'number' ? { amountMinor: value, currency } : value;
  return formatMoneyMinor(m as Money, { locale: 'en-US' });
}

export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-US', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
  });
}

export function humanize(value: string | null | undefined): string {
  if (!value) return '-';
  const text = value.replace(/[_-]+/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const STATUS_VARIANT: Record<string, BadgeVariant> = {
  active: 'success',
  approved: 'success',
  paid: 'success',
  delivered: 'success',
  confirmed: 'success',
  completed: 'success',
  processed: 'success',
  success: 'success',
  published: 'success',
  in_stock: 'success',
  refunded: 'info',
  shipped: 'info',
  partially_shipped: 'info',
  processing: 'info',
  requested: 'warning',
  pending: 'warning',
  pending_payment: 'warning',
  pending_review: 'warning',
  under_review: 'warning',
  refund_pending: 'warning',
  partially_refunded: 'warning',
  changes_requested: 'warning',
  low_stock: 'warning',
  draft: 'neutral',
  cancelled: 'destructive',
  rejected: 'destructive',
  suspended: 'destructive',
  locked: 'destructive',
  failed: 'destructive',
  hidden: 'destructive',
  out_of_stock: 'destructive',
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string | null | undefined;
  label?: string;
  className?: string;
}): React.JSX.Element {
  return (
    <Badge variant={STATUS_VARIANT[status ?? ''] ?? 'neutral'} size="sm" dot className={className}>
      <span className="text-fg-primary">{label ?? humanize(status)}</span>
    </Badge>
  );
}

type NoticeTone = 'info' | 'success' | 'warning' | 'destructive';

const NOTICE: Record<NoticeTone, { box: string; icon: typeof Info; tint: string }> = {
  info: { box: 'bg-info/10 border-info/30', icon: Info, tint: 'text-info' },
  success: { box: 'bg-success/10 border-success/30', icon: CheckCircle2, tint: 'text-success' },
  warning: { box: 'bg-warning/10 border-warning/30', icon: AlertCircle, tint: 'text-warning' },
  destructive: {
    box: 'bg-destructive/10 border-destructive/30',
    icon: AlertCircle,
    tint: 'text-destructive',
  },
};

export function Notice({
  tone = 'info',
  children,
  className,
}: {
  tone?: NoticeTone;
  children: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  const { box, icon: Icon, tint } = NOTICE[tone];
  return (
    <div
      role={tone === 'destructive' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-2xl border p-4 text-sm', box, className)}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', tint)} aria-hidden="true" />
      <div className="min-w-0 flex-1 text-fg-primary">{children}</div>
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  return (
    <section className={cn('surface-card min-w-0 p-5 sm:p-6', className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 className="font-serif text-xl font-semibold tracking-tight text-fg-primary">
                {title}
              </h2>
            )}
            {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Label and value rows. */
export function Facts({ items }: { items: Array<[string, React.ReactNode]> }): React.JSX.Element {
  return (
    <dl className="divide-y divide-border-subtle text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5">
          <dt className="text-fg-muted">{label}</dt>
          <dd className="min-w-0 break-words text-end font-medium text-fg-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Loading, error and ready states for one query. */
export function QueryView<T>({
  query,
  children,
  skeleton,
}: {
  query: Query<T>;
  children: (data: T) => React.ReactNode;
  skeleton?: React.ReactNode;
}): React.JSX.Element {
  if (query.error) {
    return <ErrorState description={query.error.message} onRetry={() => void query.reload()} />;
  }
  if (query.data === undefined) {
    return (
      <div role="status">
        <span className="sr-only">Loading</span>
        {skeleton ?? <SkeletonTable />}
      </div>
    );
  }
  return <>{children(query.data)}</>;
}

export interface Column<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  label,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  label: string;
}): React.JSX.Element {
  return (
    <div className="surface-card overflow-x-auto" data-lenis-prevent="">
      <table className="w-full text-sm" aria-label={label}>
        <thead>
          <tr className="border-b border-border-subtle bg-surface-muted">
            {columns.map((c) => (
              <th
                key={c.header}
                scope="col"
                className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider whitespace-nowrap text-fg-muted"
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="transition-colors hover:bg-surface-muted/60">
              {columns.map((c) => (
                <td key={c.header} className={cn('px-4 py-3 align-middle text-fg-primary', c.className)}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total?: number;
  onChange: (page: number) => void;
}): React.JSX.Element | null {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <span className="text-xs tabular-nums text-fg-muted">
        Page {page} of {totalPages}
        {total !== undefined ? ` (${total} in total)` : ''}
      </span>
      <div className="flex gap-2">
        <Button
          variant="tertiary"
          size="lg"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          leftIcon={<ChevronLeft className="size-4 rtl:rotate-180" />}
        >
          Previous
        </Button>
        <Button
          variant="tertiary"
          size="lg"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          rightIcon={<ChevronRight className="size-4 rtl:rotate-180" />}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

export function FilterChips<V extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: V; label: string; count?: number }>;
  value: V;
  onChange: (value: V) => void;
  label: string;
}): React.JSX.Element {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
            o.value === value
              ? 'border-accent bg-accent text-accent-foreground'
              : 'border-border-subtle bg-surface text-fg-secondary hover:bg-surface-muted'
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ms-1.5 tabular-nums">({o.count})</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}): React.JSX.Element {
  return (
    <div className="relative w-full sm:max-w-sm">
      <Search
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted"
        aria-hidden="true"
      />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-lg border border-border-default bg-surface ps-9 pe-3 text-sm text-fg-primary placeholder:text-fg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      />
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  required,
  disabled,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}): React.JSX.Element {
  const id = React.useId();
  return (
    <div className={cn('flex w-full flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-fg-primary">
        {label}
      </label>
      <select
        id={id}
        value={value}
        required={required}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-lg border border-border-default bg-surface px-3 text-sm text-fg-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-50"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Runs a write, shows the outcome as a toast and tracks the pending key. */
export function useAction(): {
  pending: string | null;
  run: (key: string, task: () => Promise<unknown>, success?: string) => Promise<boolean>;
} {
  const [pending, setPending] = React.useState<string | null>(null);
  const run = React.useCallback(
    async (key: string, task: () => Promise<unknown>, success?: string) => {
      setPending(key);
      try {
        await task();
        if (success) toast({ title: success, variant: 'success' });
        return true;
      } catch (error) {
        toast({ title: 'Action failed', description: errorMessage(error), variant: 'error' });
        return false;
      } finally {
        setPending(null);
      }
    },
    []
  );
  return { pending, run };
}

/** A dialog holding a form. The submit button stays busy while `onSubmit` runs. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  destructive,
  onSubmit,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  submitLabel: string;
  destructive?: boolean;
  /** Throw to keep the dialog open and show the message. */
  onSubmit: () => Promise<unknown>;
  children?: React.ReactNode;
}): React.JSX.Element {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) setError(null);
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-lenis-prevent="">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{title}</DialogDescription>
          )}
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {children}
          {error && <Notice tone="destructive">{error}</Notice>}
          <DialogFooter>
            <Button variant="tertiary" size="lg" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button
              type="submit"
              size="lg"
              variant={destructive ? 'destructive' : 'gold'}
              loading={busy}
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
