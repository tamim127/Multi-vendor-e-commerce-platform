'use client';

import * as React from 'react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { DataTable, FilterChips, formatDate, Pagination, QueryView, type Column } from '@/features/console/ui';

interface Row {
  id: string;
  name?: string;
  email: string;
  subject?: string;
  message?: string;
  orderId?: string | null;
  website?: string | null;
  audience?: string;
  locale?: string;
  createdAt: string;
}

type Tab = 'contact-messages' | 'affiliate-applications' | 'newsletter-subscribers';

const who: Column<Row> = {
  header: 'From',
  cell: (r) => (
    <span>
      {r.name && <strong className="block">{r.name}</strong>}
      <a href={`mailto:${r.email}`} className="text-primary hover:underline">
        {r.email}
      </a>
    </span>
  ),
};
const when: Column<Row> = { header: 'Received', cell: (r) => formatDate(r.createdAt, true), className: 'whitespace-nowrap' };

const COLUMNS: Record<Tab, Column<Row>[]> = {
  'contact-messages': [
    who,
    {
      header: 'Message',
      cell: (r) => (
        <span className="block min-w-64 max-w-xl">
          <strong>{r.subject}</strong>
          <span className="block whitespace-pre-wrap text-fg-secondary">{r.message}</span>
          {r.orderId && (
            <Link href={`/admin/orders/${encodeURIComponent(r.orderId)}`} className="text-xs text-primary hover:underline">
              Order {r.orderId}
            </Link>
          )}
        </span>
      ),
    },
    when,
  ],
  'affiliate-applications': [
    who,
    { header: 'Website', cell: (r) => r.website || '-' },
    { header: 'Audience', cell: (r) => <span className="block min-w-64 max-w-xl">{r.audience}</span> },
    when,
  ],
  'newsletter-subscribers': [who, { header: 'Language', cell: (r) => r.locale ?? '-' }, when],
};

export function AdminInboxView(): React.JSX.Element {
  const [tab, setTab] = React.useState<Tab>('contact-messages');
  const [page, setPage] = React.useState(1);
  const query = useApi<Row[]>(`/api/admin/${tab}?page=${page}&limit=25`);

  return (
    <div className="space-y-4">
      <FilterChips<Tab>
        label="Inbox"
        value={tab}
        onChange={(t) => {
          setTab(t);
          setPage(1);
        }}
        options={[
          { value: 'contact-messages', label: 'Contact messages' },
          { value: 'affiliate-applications', label: 'Affiliate applications' },
          { value: 'newsletter-subscribers', label: 'Newsletter' },
        ]}
      />
      <QueryView query={query}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title="Nothing here yet" />
          ) : (
            <>
              <DataTable label="Inbox" rows={rows} rowKey={(r) => r.id} columns={COLUMNS[tab]} />
              <Pagination
                page={page}
                totalPages={Math.max(1, Math.ceil((query.meta?.total ?? 0) / 25))}
                total={query.meta?.total}
                onChange={setPage}
              />
            </>
          )
        }
      </QueryView>
    </div>
  );
}
