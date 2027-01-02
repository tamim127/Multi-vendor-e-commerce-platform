'use client';

import * as React from 'react';
import Link from 'next/link';
import { Package, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { Textarea } from '@/components/ui/textarea/textarea';
import { EmptyState } from '@/components/ui/page/page';
import { api, useApi } from '@/features/console/api';
import {
  DataTable,
  FilterChips,
  FormDialog,
  money,
  QueryView,
  SearchBox,
  SelectField,
  StatusBadge,
} from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';
import type { SellerListing } from './seller-types';

interface CategoryNode {
  id: string;
  name: { en: string };
  children?: CategoryNode[];
}

const toMinor = (value: string): number => Math.round(Number(value) * 100);

function flatten(nodes: CategoryNode[], depth = 0): Array<{ value: string; label: string }> {
  return nodes.flatMap((n) => [
    { value: n.id, label: `${'- '.repeat(depth)}${n.name.en}` },
    ...flatten(n.children ?? [], depth + 1),
  ]);
}

const BLANK = {
  title: '',
  sku: '',
  price: '',
  compareAt: '',
  stock: '10',
  categoryId: '',
  brandId: '',
  description: '',
  imageUrl: '',
};

function NewListing({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => Promise<void>;
}): React.JSX.Element {
  const { apiPath } = useActiveStore();
  const [mode, setMode] = React.useState<'new' | 'existing'>('new');
  const [form, setForm] = React.useState(BLANK);
  const [search, setSearch] = React.useState('');
  const [picked, setPicked] = React.useState<{ id: string; title: string } | null>(null);
  const categories = useApi<CategoryNode[]>(open ? '/api/catalog/categories' : null);
  const brands = useApi<Array<{ id: string; name: string }>>(open ? '/api/catalog/brands' : null);
  const matches = useApi<Array<{ id: string; title: { en: string } }>>(
    open && mode === 'existing' && search.trim().length >= 3
      ? `/api/catalog/products?limit=6&q=${encodeURIComponent(search.trim())}`
      : null
  );

  const set = (key: keyof typeof BLANK) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const create = async () => {
    if (mode === 'existing' && !picked) throw new Error('Choose a catalog product first.');
    const priceMinor = toMinor(form.price);
    if (!(priceMinor > 0)) throw new Error('Enter a price greater than zero.');
    await api(apiPath('/api/seller/products')!, {
      method: 'POST',
      body: {
        title: mode === 'existing' ? picked!.title : form.title.trim(),
        sku: form.sku.trim(),
        priceMinor,
        compareAtPriceMinor: form.compareAt ? toMinor(form.compareAt) : undefined,
        stockQuantity: Math.max(0, Math.trunc(Number(form.stock) || 0)),
        ...(mode === 'existing'
          ? { productId: picked!.id }
          : {
              categoryId: form.categoryId || undefined,
              brandId: form.brandId || undefined,
              description: form.description.trim() || undefined,
              imageUrl: form.imageUrl.trim() || undefined,
            }),
      },
    });
    setForm(BLANK);
    setPicked(null);
    setSearch('');
    await onCreated();
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New listing"
      description="New products are reviewed before they appear in the catalog."
      submitLabel="Create listing"
      onSubmit={create}
    >
      <FilterChips
        label="Listing type"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'new', label: 'New product' },
          { value: 'existing', label: 'Sell a catalog product' },
        ]}
      />
      {mode === 'existing' ? (
        <div className="space-y-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search the catalog (3+ letters)" />
          {picked && <p className="text-sm font-semibold">Selected: {picked.title}</p>}
          {matches.error && <p className="text-sm text-destructive">{matches.error.message}</p>}
          {matches.data?.length === 0 && <p className="text-sm text-fg-muted">No catalog product matches.</p>}
          {matches.data?.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={picked?.id === p.id}
              onClick={() => setPicked({ id: p.id, title: p.title.en })}
              className="block min-h-11 w-full cursor-pointer rounded-lg border border-border-subtle px-3 text-start text-sm hover:bg-surface-muted aria-pressed:border-accent aria-pressed:bg-accent/15"
            >
              {p.title.en}
            </button>
          ))}
        </div>
      ) : (
        <>
          <Input label="Product title" required minLength={3} value={form.title} onChange={set('title')} />
          <SelectField
            label="Category"
            required
            value={form.categoryId}
            onChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}
            options={[{ value: '', label: 'Choose a category' }, ...flatten(categories.data ?? [])]}
          />
          <SelectField
            label="Brand"
            value={form.brandId}
            onChange={(v) => setForm((f) => ({ ...f, brandId: v }))}
            options={[
              { value: '', label: 'Unbranded' },
              ...(brands.data ?? []).map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
          <Textarea label="Description" value={form.description} onChange={set('description')} />
          <Input label="Image URL (optional)" type="url" value={form.imageUrl} onChange={set('imageUrl')} />
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="SKU" required minLength={3} value={form.sku} onChange={set('sku')} />
        <Input label="Stock" type="number" min={0} required value={form.stock} onChange={set('stock')} />
        <Input label="Price (USD)" type="number" min="0.01" step="0.01" required value={form.price} onChange={set('price')} />
        <Input label="Compare-at price (optional)" type="number" min="0.01" step="0.01" value={form.compareAt} onChange={set('compareAt')} />
      </div>
    </FormDialog>
  );
}

export function SellerProductsView(): React.JSX.Element {
  const { apiPath, approved } = useActiveStore();
  const query = useApi<SellerListing[]>(apiPath('/api/seller/products'));
  const [search, setSearch] = React.useState('');
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<SellerListing | null>(null);
  const [price, setPrice] = React.useState('');
  const [compareAt, setCompareAt] = React.useState('');

  const savePrice = async () => {
    const priceMinor = toMinor(price);
    if (!(priceMinor > 0)) throw new Error('Enter a price greater than zero.');
    await api(apiPath(`/api/seller/products/${encodeURIComponent(editing!.offerId)}`)!, {
      method: 'PATCH',
      body: { priceMinor, compareAtPriceMinor: compareAt ? toMinor(compareAt) : null },
    });
    await query.reload();
  };

  const newButton = (
    <Button
      variant="gold"
      size="lg"
      disabled={!approved}
      leftIcon={<Plus className="size-4" />}
      onClick={() => setCreating(true)}
    >
      New listing
    </Button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox value={search} onChange={setSearch} placeholder="Search listings by title or SKU" />
        {newButton}
      </div>
      <QueryView query={query}>
        {(list) => {
          const needle = search.trim().toLowerCase();
          const rows = list.filter((l) => !needle || `${l.title} ${l.sku}`.toLowerCase().includes(needle));
          if (rows.length === 0) {
            return (
              <EmptyState
                icon={Package}
                title={list.length ? 'No listing matches' : 'No listings yet'}
                description={list.length ? undefined : 'Create your first listing to start selling.'}
              />
            );
          }
          return (
            <DataTable
              label="Listings"
              rows={rows}
              rowKey={(l) => l.offerId}
              columns={[
                {
                  header: 'Product',
                  cell: (l) => (
                    <span className="flex min-w-60 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {l.thumbnail && <img src={l.thumbnail} alt="" className="size-11 rounded-lg object-cover" />}
                      <span>
                        {l.moderationStatus === 'approved' ? (
                          <Link href={`/products/${l.slug}`} className="block font-medium hover:text-primary">
                            {l.title}
                          </Link>
                        ) : (
                          <span className="block font-medium">{l.title}</span>
                        )}
                        <span className="font-mono text-xs text-fg-muted">{l.sku}</span>
                      </span>
                    </span>
                  ),
                },
                {
                  header: 'Price',
                  cell: (l) => (
                    <span className="whitespace-nowrap">
                      {money(l.price)}
                      {l.compareAtPrice && (
                        <s className="ms-2 text-xs text-fg-muted">{money(l.compareAtPrice)}</s>
                      )}
                    </span>
                  ),
                },
                { header: 'Available', cell: (l) => l.inventory.quantityAvailable },
                { header: 'Review', cell: (l) => <StatusBadge status={l.moderationStatus} /> },
                {
                  header: 'Actions',
                  cell: (l) => (
                    <Button
                      variant="tertiary"
                      size="lg"
                      disabled={!approved}
                      onClick={() => {
                        setEditing(l);
                        setPrice((l.price.amountMinor / 100).toFixed(2));
                        setCompareAt(l.compareAtPrice ? (l.compareAtPrice.amountMinor / 100).toFixed(2) : '');
                      }}
                    >
                      Edit price
                    </Button>
                  ),
                },
              ]}
            />
          );
        }}
      </QueryView>

      <NewListing open={creating} onOpenChange={setCreating} onCreated={query.reload} />
      <FormDialog
        open={editing !== null}
        onOpenChange={(v) => !v && setEditing(null)}
        title="Edit price"
        description={editing?.title}
        submitLabel="Save price"
        onSubmit={savePrice}
      >
        <Input label="Price" type="number" min="0.01" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
        <Input label="Compare-at price (empty to remove)" type="number" min="0.01" step="0.01" value={compareAt} onChange={(e) => setCompareAt(e.target.value)} />
      </FormDialog>
    </div>
  );
}
