'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { api } from '@/features/console/api';
import { formatDate, FormDialog, money, SelectField, StatusBadge, useAction } from '@/features/console/ui';
import { AdminList } from './admin-list';

interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number;
  min_order_minor: number;
  max_discount_minor: number | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  current_usage_count: number;
  is_active: boolean;
  starts_at: string;
  expires_at: string | null;
}

const BLANK = {
  code: '',
  description: '',
  discountType: 'percentage',
  value: '',
  minOrder: '',
  maxDiscount: '',
  usageLimit: '',
  perCustomer: '',
  startsAt: '',
  expiresAt: '',
};

const cents = (v: string) => (v ? Math.round(Number(v) * 100) : undefined);
const count = (v: string) => (v ? Math.trunc(Number(v)) : undefined);
const iso = (v: string) => (v ? new Date(v).toISOString() : undefined);

function NewCoupon({ onCreated }: { onCreated: () => Promise<void> }) {
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(BLANK);
  const field = (key: keyof typeof BLANK) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });
  const percent = form.discountType === 'percentage';

  return (
    <>
      <Button variant="gold" size="lg" leftIcon={<Plus className="size-4" />} onClick={() => setOpen(true)}>
        New coupon
      </Button>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="New coupon"
        description="Empty limits mean unlimited."
        submitLabel="Create"
        onSubmit={async () => {
          const value = percent ? count(form.value) : cents(form.value);
          if (form.code.trim().length < 2 || !value) throw new Error('A code and a discount value are required.');
          await api('/api/admin/coupons', {
            method: 'POST',
            body: {
              mode: 'create',
              code: form.code.trim().toUpperCase(),
              description: form.description,
              discountType: form.discountType,
              discountValue: value,
              minOrderMinor: cents(form.minOrder),
              maxDiscountMinor: cents(form.maxDiscount),
              usageLimit: count(form.usageLimit),
              perCustomerLimit: count(form.perCustomer),
              startsAt: iso(form.startsAt),
              expiresAt: iso(form.expiresAt),
            },
          });
          setForm(BLANK);
          await onCreated();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Code" required {...field('code')} />
          <SelectField
            label="Type"
            value={form.discountType}
            onChange={(v) => setForm((f) => ({ ...f, discountType: v }))}
            options={[
              { value: 'percentage', label: 'Percentage' },
              { value: 'fixed_amount', label: 'Fixed amount' },
            ]}
          />
          <Input label={percent ? 'Percent off' : 'Amount off'} type="number" min="1" max={percent ? 100 : undefined} step={percent ? '1' : '0.01'} required {...field('value')} />
          <Input label="Minimum order" type="number" min="0" step="0.01" {...field('minOrder')} />
          <Input label="Maximum discount" type="number" min="0.01" step="0.01" {...field('maxDiscount')} />
          <Input label="Total uses" type="number" min="1" {...field('usageLimit')} />
          <Input label="Uses per customer" type="number" min="1" {...field('perCustomer')} />
          <Input label="Starts" type="datetime-local" {...field('startsAt')} />
          <Input label="Expires" type="datetime-local" {...field('expiresAt')} />
        </div>
        <Input label="Description" {...field('description')} />
      </FormDialog>
    </>
  );
}

export function AdminCouponsView(): React.JSX.Element {
  const { pending, run } = useAction();
  return (
    <AdminList<Coupon>
      url="/api/admin/coupons"
      label="Coupons"
      rowKey={(c) => c.id}
      searchPlaceholder="Search coupon codes"
      searchText={(c) => `${c.code} ${c.description}`}
      empty="No coupons yet"
      toolbar={(q) => <NewCoupon onCreated={q.reload} />}
      columns={(q) => [
        { header: 'Code', cell: (c) => <span className="font-mono font-semibold">{c.code}</span> },
        { header: 'Discount', cell: (c) => (c.discount_type === 'percentage' ? `${c.discount_value}%` : money(c.discount_value)) },
        {
          header: 'Conditions',
          cell: (c) => (
            <span className="text-xs text-fg-muted">
              {c.min_order_minor ? `Min ${money(c.min_order_minor)}. ` : ''}
              {c.max_discount_minor ? `Max ${money(c.max_discount_minor)}. ` : ''}
              {c.per_customer_limit ? `${c.per_customer_limit} per customer.` : ''}
            </span>
          ),
        },
        { header: 'Used', cell: (c) => `${c.current_usage_count}${c.usage_limit ? ` of ${c.usage_limit}` : ''}` },
        { header: 'Ends', cell: (c) => (c.expires_at ? formatDate(c.expires_at, true) : 'Never') },
        { header: 'Status', cell: (c) => <StatusBadge status={c.is_active ? 'active' : 'draft'} label={c.is_active ? 'Active' : 'Off'} /> },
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
                    await api('/api/admin/coupons', { method: 'POST', body: { mode: 'toggle', couponId: c.id } });
                    await q.reload();
                  },
                  'Coupon updated'
                )
              }
            >
              {c.is_active ? 'Turn off' : 'Turn on'}
            </Button>
          ),
        },
      ]}
    />
  );
}
