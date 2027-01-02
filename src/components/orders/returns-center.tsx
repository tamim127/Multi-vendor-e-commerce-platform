'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { inputClass, postJson, type ApiFailure } from '@/components/forms/public-form';
import { Button } from '@/components/ui/button/button';
import { EmptyState, SkeletonTable } from '@/components/ui/page/page';
import { useAuth } from '@/features/auth/context/auth-context';
import { formatMoneyMinor } from '@/domains/catalog/utils/money';
import type { Money } from '@/domains/catalog/types/pricing';

interface Eligibility {
  orderId: string;
  items: {
    orderItemId: string;
    title: string;
    returnableQuantity: number;
    ineligibleReason: 'not_delivered' | 'window_closed' | 'already_requested' | null;
  }[];
}

interface History {
  returns: { returnId: string; orderId: string; itemsSummary: string; status: string; estimatedRefund: Money }[];
}

const REASONS = {
  not_delivered: 'Not delivered yet',
  window_closed: 'The 30-day window has closed',
  already_requested: 'A return was already requested',
};

async function getData<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: 'include' });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.error ?? `Request failed (HTTP ${res.status}).`);
  return json.data as T;
}

export function ReturnsCenter(): React.JSX.Element {
  const { customer, isLoading } = useAuth();
  const initialId = useSearchParams()?.get('orderId') ?? '';
  const [eligibility, setEligibility] = React.useState<Eligibility | null>(null);
  const [history, setHistory] = React.useState<History['returns']>([]);
  const [picked, setPicked] = React.useState<Record<string, number>>({});
  const [reason, setReason] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const loadHistory = React.useCallback(() => {
    getData<History>('/api/returns')
      .then((d) => setHistory(d.returns))
      .catch((e: Error) => setError(e.message));
  }, []);

  React.useEffect(() => {
    if (customer) loadHistory();
  }, [customer, loadHistory]);

  if (isLoading) return <SkeletonTable rows={3} />;
  if (!customer) {
    return (
      <EmptyState
        title="Sign in to start a return"
        description="Returns are linked to your account."
        action={<Button asChild><Link href="/login?redirect=/returns">Sign in</Link></Button>}
      />
    );
  }

  const lookup = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const orderId = String(new FormData(event.currentTarget).get('orderId')).trim();
    setError(null);
    setNotice(null);
    setPicked({});
    setEligibility(null);
    try {
      setEligibility(await getData<Eligibility>(`/api/returns?orderId=${encodeURIComponent(orderId)}`));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const request = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    const items = Object.entries(picked)
      .filter(([, quantity]) => quantity > 0)
      .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));
    if (!eligibility || items.length === 0) {
      setError('Choose at least one item to return.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const data = await postJson<{ returnId: string }>('/api/returns', {
        orderId: eligibility.orderId,
        reason: reason.trim(),
        items,
      });
      setNotice(`Return requested. Reference ${data.returnId}.`);
      setEligibility(null);
      setReason('');
      loadHistory();
    } catch (e) {
      setError((e as ApiFailure).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={lookup} className="surface-card flex flex-col gap-3 p-6 sm:flex-row sm:items-end">
        <label className="flex-1 space-y-1.5">
          <span className="text-xs font-semibold text-fg-primary">Order number</span>
          <input name="orderId" required minLength={5} defaultValue={initialId} className={inputClass} />
        </label>
        <Button type="submit">Find items</Button>
      </form>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="surface-card p-4 text-sm text-fg-primary">{notice}</p>}

      {eligibility && (
        <form onSubmit={request} className="surface-card space-y-4 p-6">
          {eligibility.items.map((item) => (
            <label key={item.orderItemId} className="flex items-center justify-between gap-4 text-sm">
              <span className="text-fg-primary">
                {item.title}
                {item.ineligibleReason && (
                  <span className="block text-xs text-fg-muted">{REASONS[item.ineligibleReason]}</span>
                )}
              </span>
              <select
                aria-label={`Quantity to return for ${item.title}`}
                disabled={item.returnableQuantity === 0}
                value={picked[item.orderItemId] ?? 0}
                onChange={(e) => setPicked((p) => ({ ...p, [item.orderItemId]: Number(e.target.value) }))}
                className="rounded-lg border border-border-default bg-surface px-3 py-1.5 text-fg-primary disabled:opacity-50"
              >
                {Array.from({ length: item.returnableQuantity + 1 }, (_, n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-fg-primary">Reason</span>
            <textarea required minLength={5} maxLength={1000} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} />
          </label>
          <Button type="submit" disabled={busy}>{busy ? 'Sending...' : 'Request return'}</Button>
        </form>
      )}

      {history.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-fg-primary">Your returns</h2>
          {history.map((r) => (
            <div key={r.returnId} className="surface-card flex flex-wrap justify-between gap-3 p-4 text-sm">
              <span className="text-fg-primary">
                {r.itemsSummary}
                <span className="block text-xs text-fg-muted">Order {r.orderId}</span>
              </span>
              <span className="text-end capitalize text-fg-secondary">
                {r.status.replace(/_/g, ' ')}
                <span className="block text-xs">{formatMoneyMinor(r.estimatedRefund)}</span>
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
