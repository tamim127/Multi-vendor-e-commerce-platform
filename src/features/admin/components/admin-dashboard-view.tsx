'use client';

import * as React from 'react';
import Link from 'next/link';
import { DollarSign, Package, ShoppingBag, Store, Users, Wallet } from 'lucide-react';
import { Stagger } from '@/components/motion/reveal';
import { StatCard } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { BarSeries } from '@/features/console/bars';
import { Facts, formatDate, humanize, money, Panel, QueryView, StatusBadge } from '@/features/console/ui';
import type { Money } from '@/domains/catalog/types/pricing';

export interface Metrics {
  kpis: {
    totalGmv: Money;
    totalOrders: number;
    pendingOrders: number;
    totalCustomers: number;
    totalSellers: number;
    activeProducts: number;
    pendingRefunds: number;
  };
  revenueTrend: Array<{ date: string; gmvMinor: number; orders: number }>;
  topSellers: Array<{ sellerId: string; name: string; gmv: Money; ordersCount: number }>;
  topProducts: Array<{ productId: string; title: string; revenue: Money; unitsSold: number }>;
  systemHealth: { databaseStatus: string; databaseLatencyMs: number; paymentGatewayStatus: string };
}

interface AuditRow {
  id: string;
  timestamp: string;
  actor: { name: string };
  action: string;
  outcome: string;
}

export function MetricsBody({ data }: { data: Metrics }): React.JSX.Element {
  const k = data.kpis;
  return (
    <div className="space-y-6">
      <Stagger className="grid grid-cols-2 gap-4 xl:grid-cols-3">
        <StatCard label="Gross merchandise value" value={k.totalGmv.amountMinor} format={(v) => money(Math.round(v))} icon={DollarSign} />
        <StatCard label="Orders" value={k.totalOrders} icon={ShoppingBag} hint={`${k.pendingOrders} pending`} />
        <StatCard label="Customers" value={k.totalCustomers} icon={Users} />
        <StatCard label="Sellers" value={k.totalSellers} icon={Store} />
        <StatCard label="Active products" value={k.activeProducts} icon={Package} />
        <StatCard label="Pending refunds" value={k.pendingRefunds} icon={Wallet} />
      </Stagger>
      <Panel title="Revenue by day">
        {data.revenueTrend.length === 0 ? (
          <p className="text-sm text-fg-muted">No sales in this period yet.</p>
        ) : (
          <BarSeries
            label="Daily gross merchandise value"
            data={data.revenueTrend.map((d) => ({ label: d.date, value: d.gmvMinor }))}
            format={(v) => money(v)}
          />
        )}
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Top sellers">
          <ul className="divide-y divide-border-subtle text-sm">
            {data.topSellers.map((s) => (
              <li key={s.sellerId}>
                <Link href={`/admin/sellers/${encodeURIComponent(s.sellerId)}`} className="flex min-h-11 items-center justify-between gap-3 hover:text-primary">
                  <span className="truncate">{s.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {money(s.gmv)} · {s.ordersCount}
                  </span>
                </Link>
              </li>
            ))}
            {data.topSellers.length === 0 && <li className="py-2 text-fg-muted">No sellers yet.</li>}
          </ul>
        </Panel>
        <Panel title="Top products">
          <ul className="divide-y divide-border-subtle text-sm">
            {data.topProducts.map((p) => (
              <li key={p.productId}>
                <Link href={`/admin/products/${encodeURIComponent(p.productId)}`} className="flex min-h-11 items-center justify-between gap-3 hover:text-primary">
                  <span className="min-w-0 truncate">{p.title}</span>
                  <span className="shrink-0 tabular-nums">
                    {money(p.revenue)} · {p.unitsSold} sold
                  </span>
                </Link>
              </li>
            ))}
            {data.topProducts.length === 0 && <li className="py-2 text-fg-muted">No sales yet.</li>}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

const SHORTCUTS = [
  ['Review seller applications', '/admin/sellers'],
  ['Moderate products', '/admin/products'],
  ['Handle returns', '/admin/returns'],
  ['Read contact messages', '/admin/inbox'],
] as const;

export function AdminDashboardView(): React.JSX.Element {
  const metrics = useApi<Metrics>('/api/admin/metrics?timeframe=last_30_days');
  const logs = useApi<AuditRow[]>('/api/admin/audit-logs');

  return (
    <div className="space-y-6">
      <Panel title="Administrative shortcuts">
        <div className="flex flex-wrap gap-2">
          {SHORTCUTS.map(([label, href]) => (
            <Link key={href} href={href} className="flex min-h-11 items-center rounded-full border border-border-subtle bg-surface px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground">
              {label}
            </Link>
          ))}
        </div>
      </Panel>
      <QueryView query={metrics}>
        {(data) => (
          <>
            <p className="text-xs text-fg-muted">Figures cover the last 30 days where they are sales.</p>
            <MetricsBody data={data} />
            <Panel title="System">
              <Facts
                items={[
                  ['Database', <StatusBadge key="d" status={data.systemHealth.databaseStatus === 'healthy' ? 'success' : 'failed'} label={humanize(data.systemHealth.databaseStatus)} />],
                  ['Database latency', `${data.systemHealth.databaseLatencyMs} ms`],
                  ['Payment gateway', humanize(data.systemHealth.paymentGatewayStatus)],
                ]}
              />
            </Panel>
          </>
        )}
      </QueryView>
      <Panel
        title="Recent audit log events"
        actions={
          <Link href="/admin/audit-logs" className="text-sm font-semibold text-primary hover:underline">
            View all
          </Link>
        }
      >
        <QueryView query={logs}>
          {(rows) =>
            rows.length === 0 ? (
              <p className="text-sm text-fg-muted">No events yet.</p>
            ) : (
              <ul className="divide-y divide-border-subtle text-sm">
                {rows.slice(0, 6).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span>
                      <strong>{r.actor.name}</strong> {humanize(r.action.toLowerCase())}
                    </span>
                    <span className="text-xs text-fg-muted">{formatDate(r.timestamp, true)}</span>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryView>
      </Panel>
    </div>
  );
}
