'use client';

import * as React from 'react';
import Link from 'next/link';
import { formatDate, StatusBadge } from '@/features/console/ui';
import { AdminList } from './admin-list';
import { Decide, type Decision } from './moderation';

interface ReturnRow {
  id: string;
  order_id: string;
  reason: string;
  items_summary: string;
  status: string;
  admin_note: string | null;
  created_at: string;
}

const DECISIONS: Record<string, Decision[]> = {
  requested: [
    { value: 'approved', label: 'Approve' },
    { value: 'rejected', label: 'Reject', destructive: true },
  ],
  approved: [{ value: 'completed', label: 'Goods received' }],
};

export function AdminReturnsView(): React.JSX.Element {
  return (
    <AdminList<ReturnRow>
      url="/api/admin/returns"
      label="Returns"
      rowKey={(r) => r.id}
      searchPlaceholder="Search by order number or item"
      searchText={(r) => `${r.order_id} ${r.items_summary} ${r.reason}`}
      status={{ of: (r) => r.status, options: ['requested', 'approved', 'rejected', 'completed'] }}
      empty="No return requests"
      columns={(q) => [
        {
          header: 'Order',
          cell: (r) => (
            <Link href={`/admin/orders/${encodeURIComponent(r.order_id)}`} className="font-semibold text-primary hover:underline">
              {r.order_id}
            </Link>
          ),
        },
        { header: 'Items', cell: (r) => r.items_summary },
        { header: 'Reason', cell: (r) => <span className="block max-w-64">{r.reason}</span> },
        { header: 'Requested', cell: (r) => formatDate(r.created_at) },
        { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
        {
          header: 'Actions',
          cell: (r) => (
            <Decide
              url="/api/admin/returns"
              subject={`Return for order ${r.order_id}`}
              options={DECISIONS[r.status] ?? []}
              body={(status) => ({ returnId: r.id, status })}
              noteKey="adminNote"
              onDone={q.reload}
            />
          ),
        },
      ]}
    />
  );
}
