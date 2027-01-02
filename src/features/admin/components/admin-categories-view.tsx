'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { api } from '@/features/console/api';
import { FormDialog, SelectField, StatusBadge, useAction } from '@/features/console/ui';
import { AdminList } from './admin-list';

interface Category {
  id: string;
  parent_id: string | null;
  slug: string;
  name_en: string;
  level: number;
  is_active: boolean;
}

const slugify = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function NewCategory({ categories, onCreated }: { categories: Category[]; onCreated: () => Promise<void> }) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [parentId, setParentId] = React.useState('');
  return (
    <>
      <Button variant="gold" size="lg" leftIcon={<Plus className="size-4" />} onClick={() => setOpen(true)}>
        New category
      </Button>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="New category"
        submitLabel="Create"
        onSubmit={async () => {
          if (slugify(name).length < 2) throw new Error('Enter a name of at least 2 letters or numbers.');
          await api('/api/admin/categories', {
            method: 'POST',
            body: { mode: 'create', nameEn: name.trim(), slug: slugify(name), parentId: parentId || null },
          });
          setName('');
          await onCreated();
        }}
      >
        <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} description={`Address: /categories/${slugify(name)}`} />
        <SelectField
          label="Parent"
          value={parentId}
          onChange={setParentId}
          options={[{ value: '', label: 'Top level' }, ...categories.map((c) => ({ value: c.id, label: c.name_en }))]}
        />
      </FormDialog>
    </>
  );
}

export function AdminCategoriesView(): React.JSX.Element {
  const { pending, run } = useAction();
  return (
    <AdminList<Category>
      url="/api/admin/categories"
      label="Categories"
      rowKey={(c) => c.id}
      searchPlaceholder="Search categories"
      searchText={(c) => `${c.name_en} ${c.slug}`}
      empty="No categories yet"
      toolbar={(q) => <NewCategory categories={q.data ?? []} onCreated={q.reload} />}
      columns={(q) => [
        { header: 'Name', cell: (c) => <span style={{ paddingInlineStart: `${c.level}rem` }}>{c.name_en}</span> },
        { header: 'Address', cell: (c) => <span className="font-mono text-xs">/categories/{c.slug}</span> },
        { header: 'Status', cell: (c) => <StatusBadge status={c.is_active ? 'active' : 'hidden'} label={c.is_active ? 'Active' : 'Hidden'} /> },
        {
          header: 'Actions',
          cell: (c) => (
            <Button
              variant="tertiary"
              size="lg"
              loading={pending === c.id}
              onClick={() =>
                void run(
                  c.id,
                  async () => {
                    await api('/api/admin/categories', { method: 'POST', body: { mode: 'toggle', categoryId: c.id } });
                    await q.reload();
                  },
                  'Category updated'
                )
              }
            >
              {c.is_active ? 'Hide' : 'Show'}
            </Button>
          ),
        },
      ]}
    />
  );
}
