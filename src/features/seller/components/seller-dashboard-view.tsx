'use client';

import * as React from 'react';
import Link from 'next/link';
import { Boxes, DollarSign, Package, Truck } from 'lucide-react';
import { Stagger } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button/button';
import { EmptyState, StatCard } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { BarSeries } from '@/features/console/bars';
import { formatDate, money, Panel, QueryView, StatusBadge } from '@/features/console/ui';
import type { Money } from '@/domains/catalog/types/pricing';
import { useActiveStore } from '../context/active-store';
import type { SellerAnalytics, SellerPackage } from './seller-types';

interface Dashboard {
  store: { name: string; status: string };
  last30Days: SellerAnalytics;
  estimatedCommission: Money;
  commissionBps: number;
  awaitingShipment: number;
  recentOrders: SellerPackage[];
  lowStock: Array<{ offerId: string; title: string; available: number }>;
}

export function SellerDashboardView(): React.JSX.Element {
  const { apiPath } = useActiveStore();
  const query = useApi<Dashboard>(apiPath('/api/seller/dashboard'));

  return (
    <QueryView query={query}>
      {(data) => (
        <div className="space-y-6">
          <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Revenue, 30 days"
              value={data.last30Days.revenue.amountMinor}
              format={(v) => money(Math.round(v))}
              icon={DollarSign}
              hint={`Estimated commission ${money(data.estimatedCommission)} (${data.commissionBps / 100}%)`}
            />
            <StatCard label="Paid packages, 30 days" value={data.last30Days.totalOrders} icon={Package} />
            <StatCard label="Awaiting shipment" value={data.awaitingShipment} icon={Truck} />
            <StatCard
              label="Listings"
              value={data.last30Days.activeListings}
              icon={Boxes}
              hint={`${data.last30Days.lowStockCount} low on stock`}
            />
          </Stagger>

          <Panel title="Sales trend" description="Paid sales per day over the last 30 days.">
            {data.last30Days.dailyTrends.length === 0 ? (
              <p className="text-sm text-fg-muted">No paid sales in this period yet.</p>
            ) : (
              <BarSeries
                label="Daily revenue"
                data={data.last30Days.dailyTrends.map((d) => ({ label: d.date, value: d.revenueMinor }))}
                format={(v) => money(v)}
              />
            )}
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel
              title="Recent orders"
              actions={
                <Button asChild variant="link">
                  <Link href="/seller/orders">All orders</Link>
                </Button>
              }
            >
              {data.recentOrders.length === 0 ? (
                <EmptyState title="No orders yet" />
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {data.recentOrders.map((o) => (
                    <li key={o.packageId}>
                      <Link
                        href={`/seller/orders/${encodeURIComponent(o.packageId)}`}
                        className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm hover:text-primary"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{o.packageNumber}</span>
                          <span className="text-xs text-fg-muted">{formatDate(o.createdAt)}</span>
                        </span>
                        <StatusBadge status={o.fulfillable ? o.status : o.paymentStatus} />
                        <span className="font-semibold tabular-nums">{money(o.grandTotal)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel
              title="Low stock"
              actions={
                <Button asChild variant="link">
                  <Link href="/seller/inventory">Manage stock</Link>
                </Button>
              }
            >
              {data.lowStock.length === 0 ? (
                <p className="text-sm text-fg-muted">Every listing has more than 5 units available.</p>
              ) : (
                <ul className="divide-y divide-border-subtle text-sm">
                  {data.lowStock.map((l) => (
                    <li key={l.offerId} className="flex items-center justify-between gap-3 py-3">
                      <span className="min-w-0 truncate">{l.title}</span>
                      <StatusBadge status={l.available <= 0 ? 'out_of_stock' : 'low_stock'} label={`${l.available} left`} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </QueryView>
  );
}
