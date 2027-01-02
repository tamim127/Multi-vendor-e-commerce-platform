'use client';

import * as React from 'react';
import Link from 'next/link';
import { formatDate, StatusBadge } from '@/features/console/ui';
import { AdminList } from './admin-list';
import { Decide, sellerDecisions } from './moderation';

interface Seller {
  id: string;
  name: string;
  slug: string;
  email: string;
  status: string;
  activeProductsCount: number;
  joinedAt: string;
}

export function AdminSellersView(): React.JSX.Element {
  return (
    <AdminList<Seller>
      url="/api/admin/sellers"
      label="Sellers"
      rowKey={(s) => s.id}
      searchPlaceholder="Search sellers by store or email"
      searchText={(s) => `${s.name} ${s.slug} ${s.email}`}
      status={{ of: (s) => s.status, options: ['pending_review', 'approved', 'rejected', 'suspended'] }}
      empty="No sellers yet"
      columns={(q) => [
        {
          header: 'Merchant / Store',
          cell: (s) => (
            <Link href={`/admin/sellers/${encodeURIComponent(s.id)}`} className="font-semibold text-primary hover:underline">
              {s.name}
              <span className="block text-xs font-normal text-fg-muted">{s.email}</span>
            </Link>
          ),
        },
        { header: 'Offers', cell: (s) => s.activeProductsCount },
        { header: 'Joined', cell: (s) => formatDate(s.joinedAt) },
        { header: 'Status', cell: (s) => <StatusBadge status={s.status} /> },
        {
          header: 'Actions',
          cell: (s) => (
            <Decide
              url="/api/admin/sellers"
              subject={s.name}
              options={sellerDecisions(s.status)}
              body={(status) => ({ sellerId: s.id, status })}
              noteKey="reason"
              onDone={q.reload}
            />
          ),
        },
      ]}
    />
  );
}
