'use client';

import * as React from 'react';
import Link from 'next/link';
import type { Money } from '@/domains/catalog/types/pricing';
import { formatDate, money, StatusBadge } from '@/features/console/ui';
import { AdminList } from './admin-list';

interface OrderRow {
  orderId: string;
  customerEmail: string;
  status: string;
  paymentStatus: string;
  itemCount: number;
  grandTotal: Money;
  createdAt: string;
}

export function AdminOrdersView(): React.JSX.Element {
  return (
    <AdminList<OrderRow>
      url="/api/admin/orders"
      label="Orders"
      rowKey={(o) => o.orderId}
      searchPlaceholder="Search by order number or email"
      searchText={(o) => `${o.orderId} ${o.customerEmail}`}
      status={{ of: (o) => o.status, options: ['pending_payment', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] }}
      empty="No orders yet"
      columns={() => [
        {
          header: 'Order',
          cell: (o) => (
            <Link href={`/admin/orders/${encodeURIComponent(o.orderId)}`} className="font-semibold text-primary hover:underline">
              {o.orderId}
            </Link>
          ),
        },
        { header: 'Customer', cell: (o) => o.customerEmail },
        { header: 'Items', cell: (o) => o.itemCount },
        { header: 'Total', cell: (o) => money(o.grandTotal) },
        { header: 'Placed', cell: (o) => formatDate(o.createdAt) },
        { header: 'Payment', cell: (o) => <StatusBadge status={o.paymentStatus} /> },
        { header: 'Status', cell: (o) => <StatusBadge status={o.status} /> },
      ]}
    />
  );
}
