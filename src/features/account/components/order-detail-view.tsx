'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Package } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { Textarea } from '@/components/ui/textarea/textarea';
import { EmptyState } from '@/components/ui/page/page';
import { api, useApi } from '@/features/console/api';
import {
  Facts,
  formatDate,
  FormDialog,
  humanize,
  money,
  Notice,
  Panel,
  QueryView,
  StatusBadge,
  useAction,
} from '@/features/console/ui';
import { cn } from '@/lib/utils';
import type { ApiOrder } from './order-shared';

export interface OrderDetailViewProps {
  orderId: string;
}

interface Eligibility {
  returnWindowDays: number;
  items: Array<{
    orderItemId: string;
    title: string;
    returnableQuantity: number;
  }>;
}

interface PaymentConfig {
  enabled: boolean;
  testMode: boolean;
}

const STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];
const STEP_OF: Record<string, number> = {
  pending_payment: 0,
  confirmed: 1,
  processing: 1,
  partially_shipped: 1,
  shipped: 2,
  delivered: 3,
};

export function OrderDetailView({ orderId }: OrderDetailViewProps): React.JSX.Element {
  const order = useApi<ApiOrder>(`/api/orders/${encodeURIComponent(orderId)}`);

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="lg" className="-ms-3">
        <Link href="/account/orders">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          Back to orders
        </Link>
      </Button>
      {order.error?.status === 404 ? (
        <EmptyState
          icon={Package}
          title="Order not found"
          description={`There is no order ${orderId} on your account.`}
        />
      ) : (
        <QueryView query={order}>
          {(data) => <OrderBody order={data} reload={order.reload} />}
        </QueryView>
      )}
    </div>
  );
}

function OrderBody({
  order,
  reload,
}: {
  order: ApiOrder;
  reload: () => Promise<void>;
}): React.JSX.Element {
  const id = order.orderId;
  const returns = useApi<Eligibility>(
    order.status === 'pending_payment' || order.status === 'cancelled'
      ? null
      : `/api/returns?orderId=${encodeURIComponent(id)}`
  );
  const payment = useApi<PaymentConfig>(
    order.status === 'pending_payment' ? '/api/checkout/payment-config' : null
  );
  const { pending, run } = useAction();
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [returnOpen, setReturnOpen] = React.useState(false);
  const [reason, setReason] = React.useState('');
  const [quantities, setQuantities] = React.useState<Record<string, number>>({});

  const cancellable = ['pending_payment', 'confirmed', 'processing'].includes(order.status);
  const returnable = returns.data?.items.filter((i) => i.returnableQuantity > 0) ?? [];
  const step = STEP_OF[order.status];
  const address = order.shippingAddress;

  const pay = (testOutcome: 'succeed' | 'decline') =>
    run(
      testOutcome,
      async () => {
        await api('/api/checkout/pay', { method: 'POST', body: { orderId: id, testOutcome } });
        await reload();
      },
      'Payment accepted'
    );

  return (
    <>
      <Panel
        title={id}
        description={`Placed ${formatDate(order.createdAt, true)}`}
        actions={
          <>
            {returnable.length > 0 && (
              <Button variant="tertiary" size="lg" onClick={() => setReturnOpen(true)}>
                Request a return
              </Button>
            )}
            {cancellable && (
              <Button variant="tertiary" size="lg" onClick={() => setCancelOpen(true)}>
                Cancel order
              </Button>
            )}
          </>
        }
      >
        <StatusBadge
          status={order.status}
          label={order.status === 'pending_payment' ? 'Awaiting payment' : undefined}
        />
        {step !== undefined && (
          <ol className="mt-5 grid grid-cols-4 gap-2">
            {STEPS.map((label, i) => (
              <li key={label} aria-current={i === step ? 'step' : undefined} className="space-y-2">
                <span
                  className={cn('block h-1.5 rounded-full', i <= step ? 'bg-accent' : 'bg-surface-muted')}
                />
                <span
                  className={cn(
                    'flex items-center gap-1 text-xs',
                    i <= step ? 'font-semibold text-fg-primary' : 'text-fg-muted'
                  )}
                >
                  {i <= step && <Check className="size-3 text-success" aria-hidden="true" />}
                  {label}
                </span>
              </li>
            ))}
          </ol>
        )}
        {order.trackingNumber && (
          <p className="mt-4 text-sm text-fg-secondary">
            {order.carrier} tracking number{' '}
            <span className="font-mono font-semibold">{order.trackingNumber}</span>
          </p>
        )}
      </Panel>

      {order.status === 'pending_payment' && payment.data && (
        <Notice tone="warning">
          {payment.data.enabled ? (
            <div className="space-y-3">
              <p>
                This order is waiting for payment.
                {payment.data.testMode && ' Test mode, no money is charged.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="gold" size="lg" loading={pending === 'succeed'} onClick={() => void pay('succeed')}>
                  Pay {money(order.grandTotal)}
                </Button>
                {payment.data.testMode && (
                  <Button variant="tertiary" size="lg" loading={pending === 'decline'} onClick={() => void pay('decline')}>
                    Simulate a decline
                  </Button>
                )}
              </div>
            </div>
          ) : (
            'This order is waiting for payment. Online payment is not available on this site yet; unpaid orders are released automatically.'
          )}
        </Notice>
      )}

      {order.vendorPackages.map((pkg) => (
        <Panel key={pkg.sellerId} title={pkg.sellerName} description={`${humanize(pkg.deliveryMethod)} delivery, ${pkg.estimatedDays}`}>
          <ul className="divide-y divide-border-subtle">
            {pkg.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-muted">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <Package className="size-6 text-fg-muted" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <Link href={`/products/${item.slug}`} className="block font-medium text-fg-primary hover:text-primary">
                    {item.title.en}
                  </Link>
                  <span className="text-xs text-fg-muted">
                    {item.quantity} × {money(item.unitPrice)}
                  </span>
                  {order.status === 'delivered' && (
                    <Link href={`/products/${item.slug}`} className="ms-3 text-xs font-semibold text-primary hover:underline">
                      Write a review
                    </Link>
                  )}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{money(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ))}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Delivery address">
          <address className="text-sm not-italic leading-relaxed text-fg-secondary">
            <strong className="block text-fg-primary">{address.fullName}</strong>
            {address.streetAddress}
            <br />
            {address.city}, {address.stateOrProvince} {address.postalCode}
            <br />
            {address.countryCode}
            {address.phoneNumber && (
              <>
                <br />
                {address.phoneNumber}
              </>
            )}
          </address>
        </Panel>
        <Panel title="Summary">
          <Facts
            items={[
              ['Items', money(order.itemsSubtotal)],
              ...(order.discountTotal?.amountMinor
                ? ([
                    [order.couponCode ? `Discount (${order.couponCode})` : 'Discount', `-${money(order.discountTotal.amountMinor)}`],
                  ] as Array<[string, React.ReactNode]>)
                : []),
              ['Shipping', money(order.shippingTotal)],
              ['Total', <span key="total" className="text-lg font-bold text-primary">{money(order.grandTotal)}</span>],
            ]}
          />
          <p className="mt-2 text-xs text-fg-muted">The total includes tax.</p>
        </Panel>
      </div>

      <FormDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this order?"
        description="This cannot be undone. If you already paid, a refund request is opened."
        submitLabel="Cancel order"
        destructive
        onSubmit={async () => {
          await api(`/api/orders/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: { action: 'cancel', ...(reason.trim().length >= 3 ? { reason: reason.trim() } : {}) },
          });
          await reload();
        }}
      >
        <Textarea label="Reason (optional)" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
      </FormDialog>

      <FormDialog
        open={returnOpen}
        onOpenChange={setReturnOpen}
        title="Request a return"
        description={`Items can be returned within ${returns.data?.returnWindowDays ?? 30} days of delivery.`}
        submitLabel="Send request"
        onSubmit={async () => {
          const items = returnable
            .map((i) => ({ orderItemId: i.orderItemId, quantity: quantities[i.orderItemId] ?? 0 }))
            .filter((i) => i.quantity > 0);
          if (items.length === 0) throw new Error('Choose a quantity for at least one item.');
          if (reason.trim().length < 5) throw new Error('Tell us why, in at least 5 characters.');
          await api('/api/returns', { method: 'POST', body: { orderId: id, reason: reason.trim(), items } });
          await returns.reload();
        }}
      >
        {returnable.map((i) => (
          <label key={i.orderItemId} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0">{i.title}</span>
            <input
              type="number"
              min={0}
              max={i.returnableQuantity}
              value={quantities[i.orderItemId] ?? 0}
              onChange={(e) =>
                setQuantities((q) => ({
                  ...q,
                  [i.orderItemId]: Math.min(i.returnableQuantity, Math.max(0, Math.trunc(Number(e.target.value)))),
                }))
              }
              className="h-11 w-20 shrink-0 rounded-lg border border-border-default bg-surface px-3 text-fg-primary"
            />
          </label>
        ))}
        <Textarea label="Reason" required value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
      </FormDialog>
    </>
  );
}
