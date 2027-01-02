'use client';

import * as React from 'react';
import { Sparkles } from 'lucide-react';
import type { PlatformHealthSummary } from '@/domains/ai/types/admin-ai';
import { Button } from '@/components/ui/button/button';
import { EmptyState, SkeletonTable } from '@/components/ui/page/page';
import { api, errorMessage } from '@/features/console/api';
import { FilterChips, formatDate, money, Notice, Panel } from '@/features/console/ui';

type Timeframe = 'last_7_days' | 'last_30_days' | 'last_quarter';

export function AdminAiView(): React.JSX.Element {
  const [timeframe, setTimeframe] = React.useState<Timeframe>('last_30_days');
  const [summary, setSummary] = React.useState<PlatformHealthSummary | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      setSummary(await api<PlatformHealthSummary>('/api/ai/admin', { method: 'POST', body: { timeframe } }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="sr-only">Marketplace Operations Copilot</h2>
      <Notice>
        <strong>Zero Execution Privilege.</strong> The copilot only writes advice; it cannot change anything.
        Without a live AI provider the report is sample text, so check figures against Analytics.
      </Notice>
      <div className="flex flex-wrap items-center gap-3">
        <FilterChips<Timeframe>
          label="Report period"
          value={timeframe}
          onChange={(t) => {
            setTimeframe(t);
            setSummary(null);
          }}
          options={[
            { value: 'last_7_days', label: 'Last 7 Days' },
            { value: 'last_30_days', label: 'Last 30 Days' },
            { value: 'last_quarter', label: 'Last Quarter' },
          ]}
        />
        <Button variant="gold" size="lg" loading={loading} onClick={() => void generate()} leftIcon={<Sparkles className="size-4" />}>
          Generate report
        </Button>
      </div>
      <div aria-live="polite" className="space-y-6">
        {error && <Notice tone="destructive">{error}</Notice>}
        {loading && <SkeletonTable rows={5} />}
        {!loading && !summary && !error && (
          <EmptyState icon={Sparkles} title="No report yet" description="Choose a period and generate a report." />
        )}
        {!loading && summary && (
          <>
            <Panel title={summary.period} description={`Generated ${formatDate(summary.generatedAt, true)}`}>
              <p className="text-sm">
                Reported GMV <strong>{money(summary.gmvTrend.totalGmv)}</strong> ({summary.gmvTrend.growthPercent}%
                change). Fulfilment rate {summary.orderFulfillmentRate}%.
              </p>
            </Panel>
            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title="Key insights">
                <ul className="list-disc space-y-2 ps-5 text-sm text-fg-secondary">
                  {summary.keyInsights.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Recommendations">
                <ul className="list-disc space-y-2 ps-5 text-sm text-fg-secondary">
                  {summary.advisoryRecommendations.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </Panel>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
