'use client';

import * as React from 'react';
import { CheckCircle2, DollarSign, Package, Truck } from 'lucide-react';
import { Stagger } from '@/components/motion/reveal';
import { StatCard } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { BarSeries } from '@/features/console/bars';
import { DataTable, FilterChips, money, Panel, QueryView } from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';
import type { SellerAnalytics } from './seller-types';

type Timeframe = 'last_7_days' | 'last_30_days' | 'last_quarter';

export function SellerAnalyticsView(): React.JSX.Element {
  const { apiPath } = useActiveStore();
  const [timeframe, setTimeframe] = React.useState<Timeframe>('last_30_days');
  const query = useApi<SellerAnalytics>(apiPath(`/api/seller/analytics?timeframe=${timeframe}`));

  return (
    <div className="space-y-6">
      <FilterChips<Timeframe>
        label="Time period"
        value={timeframe}
        onChange={setTimeframe}
        options={[
          { value: 'last_7_days', label: 'Last 7 days' },
          { value: 'last_30_days', label: 'Last 30 days' },
          { value: 'last_quarter', label: 'Last 90 days' },
        ]}
      />
      <QueryView query={query}>
        {(data) => (
          <div className="space-y-6">
            <Stagger className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Revenue" value={data.revenue.amountMinor} format={(v) => money(Math.round(v))} icon={DollarSign} />
              <StatCard label="Paid packages" value={data.totalOrders} icon={Package} />
              <StatCard label="To fulfil" value={data.pendingFulfillment} icon={Truck} />
              <StatCard label="Shipped or delivered" value={data.fulfilledPackages} icon={CheckCircle2} />
            </Stagger>
            {data.dailyTrends.length === 0 ? (
              <Panel title="Daily sales">
                <p className="text-sm text-fg-muted">No paid sales in this period.</p>
              </Panel>
            ) : (
              <>
                <Panel title="Daily revenue">
                  <BarSeries
                    label="Daily revenue"
                    data={data.dailyTrends.map((d) => ({ label: d.date, value: d.revenueMinor }))}
                    format={(v) => money(v)}
                  />
                </Panel>
                <DataTable
                  label="Daily sales"
                  rows={data.dailyTrends}
                  rowKey={(r) => r.date}
                  columns={[
                    { header: 'Day', cell: (r) => r.date },
                    { header: 'Packages', cell: (r) => r.ordersCount },
                    { header: 'Revenue', cell: (r) => money(r.revenueMinor) },
                  ]}
                />
              </>
            )}
          </div>
        )}
      </QueryView>
    </div>
  );
}
