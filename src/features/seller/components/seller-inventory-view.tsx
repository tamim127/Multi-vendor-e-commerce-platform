'use client';

import * as React from 'react';
import Link from 'next/link';
import { Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { EmptyState } from '@/components/ui/page/page';
import { api, useApi } from '@/features/console/api';
import { DataTable, FilterChips, FormDialog, QueryView, SearchBox, StatusBadge } from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';
import type { SellerListing } from './seller-types';

type Filter = 'all' | 'low' | 'out';

export function SellerInventoryView(): React.JSX.Element {
  const { apiPath, approved } = useActiveStore();
  const query = useApi<SellerListing[]>(apiPath('/api/seller/products'));
  const [filter, setFilter] = React.useState<Filter>('all');
  const [search, setSearch] = React.useState('');
  const [editing, setEditing] = React.useState<SellerListing | null>(null);
  const [delta, setDelta] = React.useState('');
  const [reason, setReason] = React.useState('');

  const save = async () => {
    const change = Number(delta);
    if (!Number.isInteger(change) || change === 0 || Math.abs(change) > 10000) {
      throw new Error('Enter a whole number between -10000 and 10000, not zero.');
    }
    await api(apiPath('/api/seller/inventory')!, {
      method: 'PATCH',
      body: { offerId: editing!.offerId, delta: change, reason: reason.trim() || 'Manual inventory adjustment' },
    });
    await query.reload();
  };

  return (
    <div className="space-y-4">
      <SearchBox value={search} onChange={setSearch} placeholder="Search by product or SKU" />
      <FilterChips<Filter>
        label="Stock filter"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All SKUs' },
          { value: 'low', label: 'Low stock' },
          { value: 'out', label: 'Out of stock' },
        ]}
      />
      <QueryView query={query}>
        {(list) => {
          const needle = search.trim().toLowerCase();
          const rows = list.filter((l) => {
            const available = l.inventory.quantityAvailable;
            if (filter === 'low' && (available === 0 || available > 5)) return false;
            if (filter === 'out' && available > 0) return false;
            return !needle || `${l.title} ${l.sku}`.toLowerCase().includes(needle);
          });
          if (rows.length === 0) {
            return (
              <EmptyState
                icon={Boxes}
                title={list.length ? 'Nothing matches' : 'No listings yet'}
                action={
                  list.length ? undefined : (
                    <Button asChild variant="gold">
                      <Link href="/seller/products">Create a listing</Link>
                    </Button>
                  )
                }
              />
            );
          }
          return (
            <DataTable
              label="Inventory"
              rows={rows}
              rowKey={(l) => l.offerId}
              columns={[
                {
                  header: 'Product',
                  cell: (l) => (
                    <span className="block min-w-52">
                      <span className="block font-medium">{l.title}</span>
                      <span className="font-mono text-xs text-fg-muted">{l.sku}</span>
                    </span>
                  ),
                },
                { header: 'In warehouse', cell: (l) => l.inventory.physicalStock },
                { header: 'Reserved', cell: (l) => l.inventory.reservedStock },
                { header: 'Available', cell: (l) => l.inventory.quantityAvailable },
                {
                  header: 'Status',
                  cell: (l) => (
                    <StatusBadge
                      status={
                        l.inventory.quantityAvailable === 0
                          ? 'out_of_stock'
                          : l.inventory.quantityAvailable <= 5
                            ? 'low_stock'
                            : 'in_stock'
                      }
                    />
                  ),
                },
                {
                  header: 'Actions',
                  cell: (l) => (
                    <Button
                      variant="tertiary"
                      size="lg"
                      disabled={!approved}
                      onClick={() => {
                        setEditing(l);
                        setDelta('');
                        setReason('');
                      }}
                    >
                      Adjust stock
                    </Button>
                  ),
                },
              ]}
            />
          );
        }}
      </QueryView>

      <FormDialog
        open={editing !== null}
        onOpenChange={(v) => !v && setEditing(null)}
        title="Adjust stock"
        description={editing ? `${editing.title}: ${editing.inventory.physicalStock} in warehouse, ${editing.inventory.reservedStock} reserved.` : undefined}
        submitLabel="Apply change"
        onSubmit={save}
      >
        <Input label="Change in units (use a minus sign to remove)" type="number" required value={delta} onChange={(e) => setDelta(e.target.value)} />
        <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Restock, damaged, count correction" />
      </FormDialog>
    </div>
  );
}
