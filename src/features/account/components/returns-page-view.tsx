'use client';

import * as React from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { DataTable, formatDate, money, Panel, QueryView, StatusBadge } from '@/features/console/ui';
import type { Money } from '@/domains/catalog/types/pricing';

interface Returns {
  returns: Array<{
    returnId: string;
    orderId: string;
    reason: string;
    itemsSummary: string;
    status: string;
    estimatedRefund: Money;
    createdAt: string;
  }>;
  refunds: Array<{
    refundId: string;
    orderId: string;
    reason: string;
    status: string;
    gatewayStatus: string;
    amount: Money;
    createdAt: string;
  }>;
}

const orderLink = (orderId: string) => (
  <Link href={`/account/orders/${encodeURIComponent(orderId)}`} className="font-semibold text-primary hover:underline">
    {orderId}
  </Link>
);

export function ReturnsPageView(): React.JSX.Element {
  const query = useApi<Returns>('/api/returns');
  return (
    <QueryView query={query}>
      {({ returns, refunds }) =>
        returns.length === 0 && refunds.length === 0 ? (
          <EmptyState
            icon={RotateCcw}
            title="No returns or refunds"
            description="To return an item, open a delivered order and choose Request a return."
            action={
              <Button asChild variant="gold">
                <Link href="/account/orders">View my orders</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            {returns.length > 0 && (
              <Panel title="Returns">
                <DataTable
                  label="Returns"
                  rows={returns}
                  rowKey={(r) => r.returnId}
                  columns={[
                    { header: 'Order', cell: (r) => orderLink(r.orderId) },
                    { header: 'Items', cell: (r) => r.itemsSummary },
                    { header: 'Requested', cell: (r) => formatDate(r.createdAt) },
                    { header: 'Estimate', cell: (r) => money(r.estimatedRefund) },
                    { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
                  ]}
                />
              </Panel>
            )}
            {refunds.length > 0 && (
              <Panel title="Refunds">
                <DataTable
                  label="Refunds"
                  rows={refunds}
                  rowKey={(r) => r.refundId}
                  columns={[
                    { header: 'Order', cell: (r) => orderLink(r.orderId) },
                    { header: 'Reason', cell: (r) => r.reason },
                    { header: 'Opened', cell: (r) => formatDate(r.createdAt) },
                    { header: 'Amount', cell: (r) => money(r.amount) },
                    { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
                  ]}
                />
              </Panel>
            )}
          </div>
        )
      }
    </QueryView>
  );
}
