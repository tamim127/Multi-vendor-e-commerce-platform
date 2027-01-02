'use client';

import * as React from 'react';
import Link from 'next/link';
import type { Money } from '@/domains/catalog/types/pricing';
import { formatDate, humanize, money, StatusBadge } from '@/features/console/ui';
import { AdminList } from './admin-list';
import { customerDecisions, Decide } from './moderation';

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  status: string;
  role: string;
  ordersCount: number;
  totalSpent: Money;
  createdAt: string;
}

export function AdminCustomersView(): React.JSX.Element {
  return (
    <AdminList<CustomerRow>
      url="/api/admin/customers"
      label="Customers"
      rowKey={(c) => c.id}
      searchPlaceholder="Search customers by name or email"
      searchText={(c) => `${c.name} ${c.email}`}
      status={{ of: (c) => c.status, options: ['active', 'suspended', 'locked'] }}
      empty="No customers yet"
      columns={(q) => [
        {
          header: 'Customer Identity',
          cell: (c) => (
            <Link href={`/admin/customers/${encodeURIComponent(c.id)}`} className="font-semibold text-primary hover:underline">
              {c.name}
              <span className="block text-xs font-normal text-fg-muted">{c.email}</span>
            </Link>
          ),
        },
        { header: 'Role', cell: (c) => humanize(c.role) },
        { header: 'Orders', cell: (c) => c.ordersCount },
        { header: 'Spent', cell: (c) => money(c.totalSpent) },
        { header: 'Joined', cell: (c) => formatDate(c.createdAt) },
        { header: 'Status', cell: (c) => <StatusBadge status={c.status} /> },
        {
          header: 'Actions',
          cell: (c) => (
            <Decide
              url="/api/admin/customers"
              subject={c.email}
              options={customerDecisions(c.status)}
              body={(status) => ({ customerId: c.id, status })}
              noteKey="note"
              onDone={q.reload}
            />
          ),
        },
      ]}
    />
  );
}
