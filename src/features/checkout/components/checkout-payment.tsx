'use client';

import * as React from 'react';
import Link from 'next/link';
import { postJson, type ApiFailure } from '@/components/forms/public-form';
import { Button } from '@/components/ui/button/button';

interface PaymentConfig {
  enabled: boolean;
  testMode: boolean;
}

/** Test-mode payment step. There is no real payment provider. */
export function CheckoutPayment({ orderId }: { orderId: string }): React.JSX.Element {
  const [config, setConfig] = React.useState<PaymentConfig | null>(null);
  const [paid, setPaid] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    fetch('/api/checkout/payment-config')
      .then((res) => res.json())
      .then((json) => setConfig(json?.data ?? { enabled: false, testMode: false }))
      .catch(() => setConfig({ enabled: false, testMode: false }));
  }, []);

  const pay = async (testOutcome: 'succeed' | 'decline'): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const data = await postJson<{ reference: string }>('/api/checkout/pay', { orderId, testOutcome });
      setPaid(data.reference);
    } catch (e) {
      setError((e as ApiFailure).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border-default bg-surface-muted p-4 text-sm">
      {paid ? (
        <p role="status" className="font-semibold text-success">
          Test payment recorded ({paid}). No money was charged.
        </p>
      ) : config?.enabled ? (
        <>
          <p className="font-semibold text-fg-primary">Test mode, no money is charged.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={() => void pay('succeed')}>
              Pay with test payment
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void pay('decline')}>
              Simulate a declined card
            </Button>
          </div>
        </>
      ) : (
        config && (
          <p className="text-fg-secondary">
            Online payment is not available, so this order is awaiting payment. No money has been charged.
          </p>
        )
      )}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Link href={`/orders/track?orderId=${encodeURIComponent(orderId)}`} className="inline-block font-semibold text-primary underline">
        Track this order
      </Link>
    </div>
  );
}
