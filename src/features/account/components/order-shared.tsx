'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronRight, Package } from 'lucide-react';
import type { CustomerOrder } from '@/domains/customer/types/order';
import { formatDate, money, StatusBadge } from '@/features/console/ui';

/** The API returns more statuses than the legacy domain type lists. */
export type ApiOrder = Omit<CustomerOrder, 'status'> & {
  status: string;
  discountTotal?: { amountMinor: number; currency: string };
  couponCode?: string | null;
};

export function OrderRow({ order }: { order: ApiOrder }): React.JSX.Element {
  const items = order.vendorPackages.flatMap((p) => p.items);
  const image = items.find((i) => i.imageUrl)?.imageUrl;
  return (
    <Link
      href={`/account/orders/${encodeURIComponent(order.orderId)}`}
      className="surface-card group flex items-center gap-4 p-4 transition-shadow hover:shadow-(--shadow-lift)"
    >
      <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-muted">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="size-full object-cover" />
        ) : (
          <Package className="size-6 text-fg-muted" aria-hidden="true" />
        )}
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block truncate font-semibold text-fg-primary">{order.orderId}</span>
        <span className="block truncate text-xs text-fg-muted">
          {formatDate(order.createdAt)} · {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
          {items[0] ? ` · ${items[0].title.en}` : ''}
        </span>
        <StatusBadge
          status={order.status}
          label={order.status === 'pending_payment' ? 'Awaiting payment' : undefined}
        />
      </span>
      <span className="shrink-0 font-semibold tabular-nums text-fg-primary">
        {money(order.grandTotal)}
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-fg-muted transition-transform group-hover:translate-x-1 rtl:rotate-180"
        aria-hidden="true"
      />
    </Link>
  );
}
