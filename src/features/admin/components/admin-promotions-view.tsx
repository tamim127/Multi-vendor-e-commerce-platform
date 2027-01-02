'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { api, useApi } from '@/features/console/api';
import { formatDate, FormDialog, SelectField, StatusBadge, useAction } from '@/features/console/ui';
import { AdminList } from './admin-list';

interface Promotion {
  id: string;
  name: string;
  description: string;
  banner_text: string | null;
  discount_percentage: number;
  target_category_id: string | null;
  is_active: boolean;
  starts_at: string;
  ends_at: string | null;
}

const BLANK = { name: '', description: '', percent: '', banner: '', category: '', startsAt: '', endsAt: '' };

function NewPromotion({ categories, onCreated }: { categories: Array<{ id: string; name_en: string }>; onCreated: () => Promise<void> }) {
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(BLANK);
  const field = (key: keyof typeof BLANK) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <>
      <Button variant="gold" size="lg" leftIcon={<Plus className="size-4" />} onClick={() => setOpen(true)}>
        New promotion
      </Button>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="New promotion"
        description="Promotions apply automatically at checkout."
        submitLabel="Create"
        onSubmit={async () => {
          const percent = Math.trunc(Number(form.percent));
          if (form.name.trim().length < 2 || !(percent >= 1 && percent <= 100)) {
            throw new Error('Enter a name and a discount from 1 to 100.');
          }
          await api('/api/admin/promotions', {
            method: 'POST',
            body: {
              name: form.name.trim(),
              description: form.description,
              discountPercentage: percent,
              bannerText: form.banner.trim() || undefined,
              targetCategoryId: form.category || undefined,
              startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : undefined,
              endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : undefined,
            },
          });
          setForm(BLANK);
          await onCreated();
        }}
      >
        <Input label="Name" required {...field('name')} />
        <Input label="Discount percent" type="number" min="1" max="100" required {...field('percent')} />
        <SelectField
          label="Applies to"
          value={form.category}
          onChange={(v) => setForm((f) => ({ ...f, category: v }))}
          options={[{ value: '', label: 'Whole store' }, ...categories.map((c) => ({ value: c.id, label: c.name_en }))]}
        />
        <Input label="Banner text" {...field('banner')} />
        <Input label="Description" {...field('description')} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Starts" type="datetime-local" {...field('startsAt')} />
          <Input label="Ends" type="datetime-local" {...field('endsAt')} />
        </div>
      </FormDialog>
    </>
  );
}

export function AdminPromotionsView(): React.JSX.Element {
  const { pending, run } = useAction();
  const categories = useApi<Array<{ id: string; name_en: string }>>('/api/admin/categories');
  return (
    <AdminList<Promotion>
      url="/api/admin/promotions"
      label="Promotions"
      rowKey={(p) => p.id}
      searchPlaceholder="Search promotions"
      searchText={(p) => `${p.name} ${p.description}`}
      empty="No promotions yet"
      toolbar={(q) => <NewPromotion categories={categories.data ?? []} onCreated={q.reload} />}
      columns={(q) => [
        { header: 'Name', cell: (p) => <span className="font-semibold">{p.name}</span> },
        { header: 'Discount', cell: (p) => `${p.discount_percentage}%` },
        {
          header: 'Applies to',
          cell: (p) =>
            p.target_category_id
              ? (categories.data?.find((c) => c.id === p.target_category_id)?.name_en ?? p.target_category_id)
              : 'Whole store',
        },
        { header: 'Runs', cell: (p) => `${formatDate(p.starts_at)} to ${p.ends_at ? formatDate(p.ends_at) : 'no end'}` },
        { header: 'Status', cell: (p) => <StatusBadge status={p.is_active ? 'active' : 'draft'} label={p.is_active ? 'Active' : 'Off'} /> },
        {
          header: 'Actions',
          cell: (p) => (
            <Button
              variant="tertiary"
              size="lg"
              loading={pending === p.id}
              onClick={() =>
                void run(
                  p.id,
                  async () => {
                    await api('/api/admin/promotions', { method: 'PATCH', body: { promotionId: p.id, isActive: !p.is_active } });
                    await q.reload();
                  },
                  'Promotion updated'
                )
              }
            >
              {p.is_active ? 'Turn off' : 'Turn on'}
            </Button>
          ),
        },
      ]}
    />
  );
}
