'use client';

import * as React from 'react';
import Link from 'next/link';
import { formatDate, StatusBadge } from '@/features/console/ui';
import { AdminList } from './admin-list';
import { Decide } from './moderation';

interface ReviewRow {
  id: string;
  product_id: string;
  customer_name: string;
  rating: number;
  title: string;
  comment: string;
  status: string;
  created_at: string;
}

export function AdminReviewsView(): React.JSX.Element {
  return (
    <AdminList<ReviewRow>
      url="/api/admin/reviews"
      label="Reviews"
      rowKey={(r) => r.id}
      searchPlaceholder="Search reviews"
      searchText={(r) => `${r.title} ${r.comment} ${r.customer_name}`}
      status={{ of: (r) => r.status, options: ['approved', 'flagged', 'rejected'] }}
      empty="No reviews yet"
      columns={(q) => [
        {
          header: 'Review',
          cell: (r) => (
            <span className="block min-w-64 max-w-96">
              <strong>{r.title}</strong>
              <span className="block text-fg-secondary">{r.comment}</span>
              <Link href={`/admin/products/${encodeURIComponent(r.product_id)}`} className="text-xs text-primary hover:underline">
                View product
              </Link>
            </span>
          ),
        },
        { header: 'Rating', cell: (r) => `${r.rating}/5` },
        { header: 'By', cell: (r) => r.customer_name },
        { header: 'When', cell: (r) => formatDate(r.created_at) },
        { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
        {
          header: 'Actions',
          cell: (r) => (
            <Decide
              url="/api/admin/reviews"
              subject={r.title}
              options={[
                { value: 'approved', label: 'Approve' },
                { value: 'flagged', label: 'Flag' },
                { value: 'rejected', label: 'Reject', destructive: true },
              ].filter((d) => d.value !== r.status)}
              body={(status) => ({ reviewId: r.id, status })}
              onDone={q.reload}
            />
          ),
        },
      ]}
    />
  );
}
