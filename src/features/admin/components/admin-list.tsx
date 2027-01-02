'use client';

import * as React from 'react';
import { EmptyState } from '@/components/ui/page/page';
import { useApi, type Query } from '@/features/console/api';
import {
  DataTable,
  FilterChips,
  humanize,
  Pagination,
  QueryView,
  SearchBox,
  type Column,
} from '@/features/console/ui';

const PAGE_SIZE = 20;

export interface AdminListProps<T> {
  url: string;
  label: string;
  rowKey: (row: T) => string;
  columns: (query: Query<T[]>) => Column<T>[];
  /** Text the search box matches against. Omit to hide search. */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  status?: { of: (row: T) => string; options: string[] };
  empty: string;
  toolbar?: (query: Query<T[]>) => React.ReactNode;
}

/** A fetched list with search, status filter, paging and its loading, empty and error states. */
export function AdminList<T>({
  url,
  label,
  rowKey,
  columns,
  searchText,
  searchPlaceholder,
  status,
  empty,
  toolbar,
}: AdminListProps<T>): React.JSX.Element {
  const query = useApi<T[]>(url);
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState('all');
  const [page, setPage] = React.useState(1);

  return (
    <div className="space-y-4">
      {(searchText || toolbar) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {searchText && (
            <SearchBox
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder={searchPlaceholder ?? 'Search'}
            />
          )}
          {toolbar?.(query)}
        </div>
      )}
      {status && (
        <FilterChips
          label={`${label} status`}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
          options={['all', ...status.options].map((v) => ({ value: v, label: humanize(v) }))}
        />
      )}
      <QueryView query={query}>
        {(rows) => {
          const needle = search.trim().toLowerCase();
          const shown = rows.filter(
            (r) =>
              (filter === 'all' || status?.of(r) === filter) &&
              (!needle || searchText?.(r).toLowerCase().includes(needle))
          );
          if (shown.length === 0) {
            return <EmptyState title={rows.length ? 'Nothing matches' : empty} />;
          }
          const totalPages = Math.ceil(shown.length / PAGE_SIZE);
          const current = Math.min(page, totalPages);
          return (
            <>
              <DataTable
                label={label}
                rows={shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
                rowKey={rowKey}
                columns={columns(query)}
              />
              <Pagination page={current} totalPages={totalPages} total={shown.length} onChange={setPage} />
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
