'use client';

import * as React from 'react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import {
  DataTable,
  FilterChips,
  humanize,
  Pagination,
  QueryView,
  SearchBox,
  StatusBadge,
} from '@/features/console/ui';
import { Decide, productDecisions } from './moderation';

interface ProductRow {
  id: string;
  sku: string;
  title_en: string;
  moderation_status: string;
  is_active: boolean;
  brand_name: string | null;
  category_name: string | null;
}

export function AdminProductsView(): React.JSX.Element {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState('all');
  const needle = React.useDeferredValue(search.trim());
  const params = new URLSearchParams({ limit: '50', page: String(page) });
  if (needle) params.set('q', needle);
  if (status !== 'all') params.set('status', status);
  const query = useApi<ProductRow[]>(`/api/admin/products?${params}`);

  return (
    <div className="space-y-4">
      <SearchBox
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Search canonical catalog products by title or SKU"
      />
      <FilterChips
        label="Moderation status"
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        options={['all', 'pending_review', 'approved', 'flagged', 'rejected'].map((v) => ({
          value: v,
          label: humanize(v),
        }))}
      />
      <QueryView query={query}>
        {(rows) => {
          return (
            <>
              {rows.length === 0 ? (
                <EmptyState title="No products to show" />
              ) : (
                <DataTable
                  label="Products"
                  rows={rows}
                  rowKey={(p) => p.id}
                  columns={[
                    {
                      header: 'Canonical Product',
                      cell: (p) => (
                        <Link href={`/admin/products/${encodeURIComponent(p.id)}`} className="block min-w-56 font-semibold text-primary hover:underline">
                          {p.title_en}
                          <span className="block font-mono text-xs font-normal text-fg-muted">{p.sku}</span>
                        </Link>
                      ),
                    },
                    { header: 'Brand', cell: (p) => p.brand_name ?? '-' },
                    { header: 'Category', cell: (p) => p.category_name ?? '-' },
                    { header: 'Moderation', cell: (p) => <StatusBadge status={p.moderation_status} /> },
                    {
                      header: 'Actions',
                      cell: (p) => (
                        <Decide
                          url="/api/admin/products"
                          subject={p.title_en}
                          options={productDecisions(p.moderation_status)}
                          body={(moderationStatus) => ({ productId: p.id, moderationStatus })}
                          noteKey="reason"
                          onDone={query.reload}
                        />
                      ),
                    },
                  ]}
                />
              )}
              <Pagination
                page={page}
                totalPages={Math.max(1, Math.ceil((query.meta?.total ?? 0) / 50))}
                total={query.meta?.total}
                onChange={setPage}
              />
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
