'use client';

import * as React from 'react';
import Link from 'next/link';
import { Package } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { FilterChips, QueryView, SearchBox } from '@/features/console/ui';
import { OrderRow, type ApiOrder } from './order-shared';

const FILTERS = {
  all: () => true,
  unpaid: (s: string) => s === 'pending_payment',
  open: (s: string) => ['confirmed', 'processing', 'pending', 'partially_shipped', 'shipped'].includes(s),
  delivered: (s: string) => s === 'delivered',
  cancelled: (s: string) => ['cancelled', 'refunded', 'partially_refunded'].includes(s),
};

type Filter = keyof typeof FILTERS;

export function OrdersPageView(): React.JSX.Element {
  const orders = useApi<ApiOrder[]>('/api/orders');
  const [filter, setFilter] = React.useState<Filter>('all');
  const [search, setSearch] = React.useState('');

  return (
    <div className="space-y-4">
      <SearchBox value={search} onChange={setSearch} placeholder="Search by order number or product" />
      <FilterChips<Filter>
        label="Filter orders"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'unpaid', label: 'Awaiting payment' },
          { value: 'open', label: 'In progress' },
          { value: 'delivered', label: 'Delivered' },
          { value: 'cancelled', label: 'Cancelled or refunded' },
        ]}
      />
      <QueryView query={orders}>
        {(list) => {
          const needle = search.trim().toLowerCase();
          const shown = list.filter(
            (o) =>
              FILTERS[filter](o.status) &&
              (!needle ||
                o.orderId.toLowerCase().includes(needle) ||
                o.vendorPackages.some((p) => p.items.some((i) => i.title.en.toLowerCase().includes(needle))))
          );
          if (shown.length === 0) {
            return (
              <EmptyState
                icon={Package}
                title={list.length === 0 ? 'No orders yet' : 'No orders match'}
                description={
                  list.length === 0
                    ? 'When you place an order it will show up here.'
                    : 'Try another filter or search term.'
                }
                action={
                  list.length === 0 ? (
                    <Button asChild variant="gold">
                      <Link href="/products">Browse products</Link>
                    </Button>
                  ) : (
                    <Button
                      variant="tertiary"
                      onClick={() => {
                        setFilter('all');
                        setSearch('');
                      }}
                    >
                      Clear filters
                    </Button>
                  )
                }
              />
            );
          }
          return (
            <div className="space-y-3">
              {shown.map((o) => (
                <OrderRow key={o.orderId} order={o} />
              ))}
            </div>
          );
        }}
      </QueryView>
    </div>
  );
}
