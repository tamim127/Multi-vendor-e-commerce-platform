'use client';

import * as React from 'react';
import { useApi } from '@/features/console/api';
import { FilterChips, QueryView } from '@/features/console/ui';
import { MetricsBody, type Metrics } from './admin-dashboard-view';

type Timeframe = 'last_7_days' | 'last_30_days' | 'last_quarter';

export function AdminAnalyticsView(): React.JSX.Element {
  const [timeframe, setTimeframe] = React.useState<Timeframe>('last_30_days');
  const query = useApi<Metrics>(`/api/admin/metrics?timeframe=${timeframe}`);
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
      <QueryView query={query}>{(data) => <MetricsBody data={data} />}</QueryView>
    </div>
  );
}
