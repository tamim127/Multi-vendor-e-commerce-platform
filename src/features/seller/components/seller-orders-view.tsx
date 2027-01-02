'use client';

import * as React from 'react';
import Link from 'next/link';
import { Truck } from 'lucide-react';
import { EmptyState } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { DataTable, FilterChips, formatDate, money, QueryView, SearchBox, StatusBadge } from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';
import { FulfilmentActions } from './fulfilment-actions';
import type { SellerPackage } from './seller-types';

type Filter = 'all' | 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export function SellerOrdersView(): React.JSX.Element {
  const { apiPath } = useActiveStore();
  const query = useApi<SellerPackage[]>(apiPath('/api/seller/orders'));
  const [filter, setFilter] = React.useState<Filter>('all');
  const [search, setSearch] = React.useState('');

  return (
    <div className="space-y-4">
      <SearchBox value={search} onChange={setSearch} placeholder="Search by package, order or buyer" />
      <FilterChips<Filter>
        label="Package status"
        value={filter}
        onChange={setFilter}
        options={(['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const).map((v) => ({
          value: v,
          label: v.charAt(0).toUpperCase() + v.slice(1),
        }))}
      />
      <QueryView query={query}>
        {(list) => {
          const needle = search.trim().toLowerCase();
          const rows = list.filter(
            (p) =>
              (filter === 'all' || p.status === filter) &&
              (!needle || `${p.packageNumber} ${p.packageId} ${p.orderId} ${p.customer.name}`.toLowerCase().includes(needle))
          );
          if (rows.length === 0) {
            return <EmptyState icon={Truck} title={list.length ? 'No package matches' : 'No orders yet'} />;
          }
          return (
            <DataTable
              label="Packages"
              rows={rows}
              rowKey={(p) => p.packageId}
              columns={[
                {
                  header: 'Package',
                  cell: (p) => (
                    <Link href={`/seller/orders/${encodeURIComponent(p.packageId)}`} className="block min-w-40 font-semibold text-primary hover:underline">
                      {p.packageNumber}
                      <span className="block text-xs font-normal text-fg-muted">{formatDate(p.createdAt)}</span>
                    </Link>
                  ),
                },
                { header: 'Buyer', cell: (p) => `${p.customer.name}, ${p.customer.city}` },
                { header: 'Total', cell: (p) => money(p.grandTotal) },
                { header: 'Payment', cell: (p) => <StatusBadge status={p.paymentStatus} /> },
                { header: 'Status', cell: (p) => <StatusBadge status={p.status} /> },
                { header: 'Actions', cell: (p) => <FulfilmentActions pkg={p} onChanged={query.reload} /> },
              ]}
            />
          );
        }}
      </QueryView>
    </div>
  );
}
