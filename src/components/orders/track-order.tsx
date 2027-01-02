'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { inputClass, postJson, type ApiFailure } from '@/components/forms/public-form';
import { Button } from '@/components/ui/button/button';

interface Tracking {
  orderId: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: string;
  estimatedDelivery: string | null;
  destination: { city: string; country: string };
  packages: {
    packageNumber: string;
    status: string;
    carrier: string | null;
    trackingNumber: string | null;
    items: { title: string; quantity: number }[];
  }[];
  timeline: { scope: string; status: string; at: string }[];
}

const label = (value: string): string => value.replace(/_/g, ' ');

export function TrackOrder(): React.JSX.Element {
  const initialId = useSearchParams()?.get('orderId') ?? '';
  const [result, setResult] = React.useState<Tracking | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(
        await postJson<Tracking>('/api/order-tracking', {
          orderId: String(form.get('orderId')).trim(),
          email: String(form.get('email')).trim(),
        })
      );
    } catch (e) {
      setError((e as ApiFailure).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="surface-card grid gap-4 p-6 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-fg-primary">Order number</span>
          <input name="orderId" required minLength={5} defaultValue={initialId} className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-semibold text-fg-primary">Email used at checkout</span>
          <input name="email" type="email" required className={inputClass} />
        </label>
        <Button type="submit" disabled={busy} className="sm:col-span-2">
          {busy ? 'Looking up...' : 'Track order'}
        </Button>
      </form>

      {error && <p role="alert" className="surface-card p-4 text-sm text-destructive">{error}</p>}

      {result && (
        <div className="space-y-4" aria-live="polite">
          <div className="surface-card space-y-1 p-6 text-sm text-fg-secondary">
            <h2 className="text-lg font-semibold text-fg-primary">Order {result.orderId}</h2>
            <p className="capitalize">Status: {label(result.status)}</p>
            <p className="capitalize">Payment: {label(result.paymentStatus)}</p>
            <p>Shipping to {result.destination.city}, {result.destination.country}</p>
            {result.estimatedDelivery && <p>Estimated delivery: {result.estimatedDelivery}</p>}
          </div>
          {result.packages.map((p) => (
            <div key={p.packageNumber} className="surface-card space-y-2 p-6 text-sm text-fg-secondary">
              <h3 className="font-semibold capitalize text-fg-primary">
                Package {p.packageNumber}: {label(p.status)}
              </h3>
              {p.trackingNumber && <p>{p.carrier} {p.trackingNumber}</p>}
              <ul className="list-disc ps-5">
                {p.items.map((item) => (
                  <li key={item.title}>{item.quantity} x {item.title}</li>
                ))}
              </ul>
            </div>
          ))}
          <ol className="surface-card space-y-3 p-6">
            {result.timeline.map((entry, i) => (
              <li key={`${entry.at}-${i}`} className="flex justify-between gap-4 text-sm">
                <span className="capitalize text-fg-primary">{entry.scope}: {label(entry.status)}</span>
                <time className="text-fg-muted">{new Date(entry.at).toLocaleString()}</time>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
