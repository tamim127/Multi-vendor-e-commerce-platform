'use client';

import * as React from 'react';
import Link from 'next/link';
import { formatDate, humanize, money, Notice, StatusBadge } from '@/features/console/ui';
import { AdminList } from './admin-list';
import { Decide } from './moderation';

interface RefundRow {
  id: string;
  order_id: string;
  amount_minor: number;
  currency: string;
  reason: string;
  status: string;
  payment_gateway_status: string;
  created_at: string;
}

export function AdminRefundsView(): React.JSX.Element {
  return (
    <div className="space-y-4">
      <Notice>
        Approving records the decision only. No money moves automatically, and approval is refused until a
        payment gateway is configured.
      </Notice>
      <AdminList<RefundRow>
        url="/api/admin/refunds"
        label="Refunds"
        rowKey={(r) => r.id}
        searchPlaceholder="Search by order number"
        searchText={(r) => `${r.order_id} ${r.reason}`}
        status={{ of: (r) => r.status, options: ['pending', 'approved', 'rejected'] }}
        empty="No refund requests"
        columns={(q) => [
          {
            header: 'Order',
            cell: (r) => (
              <Link href={`/admin/orders/${encodeURIComponent(r.order_id)}`} className="font-semibold text-primary hover:underline">
                {r.order_id}
              </Link>
            ),
          },
          { header: 'Amount', cell: (r) => money(r.amount_minor, r.currency) },
          { header: 'Reason', cell: (r) => <span className="block max-w-64">{r.reason}</span> },
          { header: 'Opened', cell: (r) => formatDate(r.created_at) },
          { header: 'Gateway', cell: (r) => humanize(r.payment_gateway_status) },
          { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
          {
            header: 'Actions',
            cell: (r) => (
              <Decide
                url="/api/admin/refunds"
                subject={`${money(r.amount_minor, r.currency)} for order ${r.order_id}`}
                options={
                  r.status === 'pending'
                    ? [
                        { value: 'approved', label: 'Approve' },
                        { value: 'rejected', label: 'Reject', destructive: true },
                      ]
                    : []
                }
                body={(status) => ({ refundId: r.id, status })}
                noteKey="adminNote"
                onDone={q.reload}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
