'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { Facts, formatDate, humanize, money, Panel, QueryView, StatusBadge } from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';
import { FulfilmentActions } from './fulfilment-actions';
import type { SellerPackageDetail } from './seller-types';

export function SellerOrderDetailView({ orderId }: { orderId: string }): React.JSX.Element {
  const { apiPath } = useActiveStore();
  const query = useApi<SellerPackageDetail>(apiPath(`/api/seller/orders/${encodeURIComponent(orderId)}`));

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="lg" className="-ms-3">
        <Link href="/seller/orders">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          Back to orders
        </Link>
      </Button>
      {query.error?.status === 404 ? (
        <EmptyState icon={Truck} title="Package not found" description={`Your store has no package ${orderId}.`} />
      ) : (
        <QueryView query={query}>
          {(pkg) => (
            <div className="space-y-6">
              <Panel
                title={pkg.packageNumber}
                description={`Order ${pkg.orderId}, ${formatDate(pkg.createdAt, true)}`}
                actions={<FulfilmentActions pkg={pkg} onChanged={query.reload} />}
              >
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={pkg.status} />
                  <StatusBadge status={pkg.paymentStatus} />
                </div>
              </Panel>
              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="Items">
                  <ul className="divide-y divide-border-subtle text-sm">
                    {pkg.items.map((i) => (
                      <li key={i.id} className="flex justify-between gap-3 py-3">
                        <span className="min-w-0">
                          <span className="block font-medium">{i.title}</span>
                          <span className="text-xs text-fg-muted">
                            {i.sku} · {i.quantity} × {money(i.unitPrice)}
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums">{money(i.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  <Facts items={[['Subtotal', money(pkg.subtotal)], ['Total', money(pkg.grandTotal)]]} />
                </Panel>
                <Panel title="Delivery">
                  {pkg.shippingAddress ? (
                    <address className="text-sm not-italic leading-relaxed text-fg-secondary">
                      <strong className="block text-fg-primary">{pkg.shippingAddress['name'] ?? pkg.shippingAddress['fullName']}</strong>
                      {pkg.shippingAddress['address'] ?? pkg.shippingAddress['street']}
                      <br />
                      {pkg.shippingAddress['city']}, {pkg.shippingAddress['state']} {pkg.shippingAddress['postalCode']}
                      <br />
                      {pkg.shippingAddress['country']}
                      {pkg.shippingAddress['phone'] && (
                        <>
                          <br />
                          {pkg.shippingAddress['phone']}
                        </>
                      )}
                    </address>
                  ) : (
                    <p className="text-sm text-fg-muted">The address is shown once the order is paid.</p>
                  )}
                  <div className="mt-4">
                    <Facts
                      items={[
                        ['Method', humanize(pkg.deliveryMethod)],
                        ['Carrier', pkg.carrier ?? '-'],
                        ['Tracking number', pkg.trackingNumber ?? '-'],
                      ]}
                    />
                  </div>
                </Panel>
              </div>
              <Panel title="History">
                {pkg.history.length === 0 ? (
                  <p className="text-sm text-fg-muted">No status changes yet.</p>
                ) : (
                  <ol className="space-y-3 text-sm">
                    {pkg.history.map((h) => (
                      <li key={`${h.at}-${h.to}`} className="flex flex-wrap justify-between gap-2">
                        <span>
                          {humanize(h.from)} to <strong>{humanize(h.to)}</strong>
                        </span>
                        <span className="text-fg-muted">{formatDate(h.at, true)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Panel>
            </div>
          )}
        </QueryView>
      )}
    </div>
  );
}
