'use client';

import * as React from 'react';
import Link from 'next/link';
import type { Money } from '@/domains/catalog/types/pricing';
import { Button } from '@/components/ui/button/button';
import { Textarea } from '@/components/ui/textarea/textarea';
import { api } from '@/features/console/api';
import { Facts, formatDate, humanize, money, Panel, StatusBadge, useAction } from '@/features/console/ui';
import { DetailPage } from './admin-detail';
import { Decide } from './moderation';

interface Order {
  orderId: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  paymentMethod: string;
  deliveryMethod: string;
  customer: { id: string; email: string; name: string };
  contactEmail: string | null;
  shippingAddress: Record<string, string> | null;
  itemsSubtotal: Money;
  discountTotal: Money;
  couponCode: string | null;
  shippingTotal: Money;
  taxTotal: Money;
  grandTotal: Money;
  packages: Array<{ packageId: string; packageNumber: string; sellerId: string; sellerName: string; status: string; carrier: string | null; trackingNumber: string | null }>;
  items: Array<{ orderItemId: string; packageId: string; productId: string; title: string; quantity: number; lineTotal: Money }>;
  payments: Array<{ paymentId: string; provider: string; status: string; testMode: boolean; amount: Money; createdAt: string }>;
  refunds: Array<{ refundId: string; status: string; amount: Money; reason: string }>;
  returns: Array<{ returnId: string; status: string; itemsSummary: string }>;
  timeline: Array<{ scope: string; previousStatus: string | null; newStatus: string; actorRole: string; at: string }>;
  notes: Array<{ id: string; authorName: string; note: string; at: string }>;
  createdAt: string;
}

// The server's allowed moves; refunds go through the refund queue.
const NEXT: Record<string, string[]> = {
  pending_payment: ['cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['partially_shipped', 'shipped', 'cancelled'],
  partially_shipped: ['shipped', 'delivered'],
  shipped: ['delivered'],
};

function Notes({ order, reload }: { order: Order; reload: () => Promise<void> }) {
  const [note, setNote] = React.useState('');
  const { pending, run } = useAction();
  return (
    <Panel title="Internal notes">
      <ul className="mb-4 space-y-3 text-sm">
        {order.notes.map((n) => (
          <li key={n.id}>
            {n.note}
            <span className="block text-xs text-fg-muted">
              {n.authorName}, {formatDate(n.at, true)}
            </span>
          </li>
        ))}
        {order.notes.length === 0 && <li className="text-fg-muted">No notes yet.</li>}
      </ul>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run(
            'note',
            async () => {
              await api('/api/admin/orders', { method: 'PATCH', body: { action: 'add_note', orderId: order.orderId, note: note.trim() } });
              setNote('');
              await reload();
            },
            'Note added'
          );
        }}
      >
        <Textarea label="New note" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        <Button type="submit" variant="tertiary" size="lg" disabled={note.trim().length < 2} loading={pending === 'note'}>
          Add note
        </Button>
      </form>
    </Panel>
  );
}

export function AdminOrderDetailView({ orderId }: { orderId: string }): React.JSX.Element {
  return (
    <DetailPage<Order> url={`/api/admin/orders/${encodeURIComponent(orderId)}`} back="/admin/orders" noun="Order">
      {(o, reload) => (
        <>
          <Panel
            title={o.orderId}
            description={`Placed ${formatDate(o.createdAt, true)}`}
            actions={
              <Decide
                url="/api/admin/orders"
                subject={o.orderId}
                options={(NEXT[o.status] ?? []).map((value) => ({
                  value,
                  label: value === 'cancelled' ? 'Cancel order' : `Mark ${humanize(value).toLowerCase()}`,
                  destructive: value === 'cancelled',
                }))}
                body={(status) => ({ action: 'transition', orderId: o.orderId, status })}
                noteKey="reason"
                onDone={reload}
              />
            }
          >
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={o.status} />
              <StatusBadge status={o.paymentStatus} />
            </div>
          </Panel>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Customer and delivery">
              <Facts
                items={[
                  [
                    'Customer',
                    <Link key="c" href={`/admin/customers/${encodeURIComponent(o.customer.id)}`} className="text-primary hover:underline">
                      {o.customer.name}
                    </Link>,
                  ],
                  ['Email', o.contactEmail ?? o.customer.email],
                  [
                    'Address',
                    o.shippingAddress
                      ? ['name', 'address', 'street', 'city', 'state', 'postalCode', 'country']
                          .map((k) => o.shippingAddress?.[k])
                          .filter(Boolean)
                          .join(', ')
                      : '-',
                  ],
                  ['Delivery', humanize(o.deliveryMethod)],
                  ['Payment method', humanize(o.paymentMethod)],
                ]}
              />
            </Panel>
            <Panel title="Totals">
              <Facts
                items={[
                  ['Items', money(o.itemsSubtotal)],
                  [o.couponCode ? `Discount (${o.couponCode})` : 'Discount', money(o.discountTotal)],
                  ['Shipping', money(o.shippingTotal)],
                  ['Tax', money(o.taxTotal)],
                  ['Total', money(o.grandTotal)],
                ]}
              />
            </Panel>
          </div>
          {o.packages.map((p) => (
            <Panel key={p.packageId} title={p.packageNumber} description={p.sellerName} actions={<StatusBadge status={p.status} />}>
              <ul className="divide-y divide-border-subtle text-sm">
                {o.items
                  .filter((i) => i.packageId === p.packageId)
                  .map((i) => (
                    <li key={i.orderItemId} className="flex justify-between gap-3 py-2.5">
                      <Link href={`/admin/products/${encodeURIComponent(i.productId)}`} className="min-w-0 hover:text-primary">
                        {i.quantity} × {i.title}
                      </Link>
                      <span className="tabular-nums">{money(i.lineTotal)}</span>
                    </li>
                  ))}
              </ul>
              {p.trackingNumber && (
                <p className="mt-2 text-xs text-fg-muted">
                  {p.carrier} {p.trackingNumber}
                </p>
              )}
            </Panel>
          ))}
          {(o.payments.length > 0 || o.refunds.length > 0 || o.returns.length > 0) && (
            <Panel title="Payments, returns and refunds">
              <ul className="space-y-2 text-sm">
                {o.payments.map((p) => (
                  <li key={p.paymentId} className="flex flex-wrap items-center gap-2">
                    {p.provider} payment {money(p.amount)}
                    {p.testMode && ' (test mode)'} <StatusBadge status={p.status} />
                  </li>
                ))}
                {o.returns.map((r) => (
                  <li key={r.returnId} className="flex flex-wrap items-center gap-2">
                    <Link href="/admin/returns" className="text-primary hover:underline">
                      Return
                    </Link>
                    {r.itemsSummary} <StatusBadge status={r.status} />
                  </li>
                ))}
                {o.refunds.map((r) => (
                  <li key={r.refundId} className="flex flex-wrap items-center gap-2">
                    <Link href="/admin/refunds" className="text-primary hover:underline">
                      Refund
                    </Link>
                    {money(r.amount)} <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Timeline">
              <ol className="space-y-2 text-sm">
                {o.timeline.map((t, i) => (
                  <li key={`${t.at}-${i}`} className="flex flex-wrap justify-between gap-2">
                    <span>
                      {humanize(t.scope)}: {humanize(t.newStatus)} by {humanize(t.actorRole).toLowerCase()}
                    </span>
                    <span className="text-xs text-fg-muted">{formatDate(t.at, true)}</span>
                  </li>
                ))}
                {o.timeline.length === 0 && <li className="text-fg-muted">No status changes yet.</li>}
              </ol>
            </Panel>
            <Notes order={o} reload={reload} />
          </div>
        </>
      )}
    </DetailPage>
  );
}
