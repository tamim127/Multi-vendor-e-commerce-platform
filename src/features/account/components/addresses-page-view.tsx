'use client';

import * as React from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/features/auth';
import type {
  AddressLabel,
  AddressUpsertInput,
  CustomerAddress,
} from '@/domains/customer/types/address';
import { AddressUpsertSchema } from '@/domains/customer/schemas';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Input } from '@/components/ui/input/input';
import { EmptyState } from '@/components/ui/page/page';
import { FormDialog, humanize, SelectField, useAction } from '@/features/console/ui';

const BLANK: AddressUpsertInput = {
  label: 'home',
  fullName: '',
  streetAddress: '',
  streetAddress2: '',
  city: '',
  stateOrProvince: '',
  postalCode: '',
  countryCode: 'US',
  phoneNumber: '',
  isDefaultShipping: false,
  isDefaultBilling: false,
};

const TEXT_FIELDS = [
  ['fullName', 'Full name', 'name'],
  ['streetAddress', 'Street address', 'address-line1'],
  ['streetAddress2', 'Apartment, suite (optional)', 'address-line2'],
  ['city', 'City', 'address-level2'],
  ['stateOrProvince', 'State or province', 'address-level1'],
  ['postalCode', 'Postal code', 'postal-code'],
  ['countryCode', '2-letter country code', 'country'],
  ['phoneNumber', 'Phone', 'tel'],
] as const;

export function AddressesPageView(): React.JSX.Element {
  const {
    addresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultShippingAddress,
    setDefaultBillingAddress,
  } = useAuth();
  const { pending, run } = useAction();
  const [editing, setEditing] = React.useState<CustomerAddress | 'new' | null>(null);
  const [removing, setRemoving] = React.useState<CustomerAddress | null>(null);
  const [form, setForm] = React.useState<AddressUpsertInput>(BLANK);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const open = (address: CustomerAddress | 'new') => {
    setErrors({});
    if (address === 'new') {
      const first = addresses.length === 0;
      setForm({ ...BLANK, isDefaultShipping: first, isDefaultBilling: first });
    } else {
      setForm({ ...BLANK, ...address, streetAddress2: address.streetAddress2 ?? '' });
    }
    setEditing(address);
  };

  const save = async () => {
    const payload: AddressUpsertInput = {
      label: form.label,
      fullName: form.fullName.trim(),
      streetAddress: form.streetAddress.trim(),
      streetAddress2: form.streetAddress2?.trim() || undefined,
      city: form.city.trim(),
      stateOrProvince: form.stateOrProvince.trim(),
      postalCode: form.postalCode.trim(),
      countryCode: form.countryCode.trim().toUpperCase(),
      phoneNumber: form.phoneNumber.trim(),
      isDefaultShipping: form.isDefaultShipping,
      isDefaultBilling: form.isDefaultBilling,
    };
    const check = AddressUpsertSchema.safeParse(payload);
    if (!check.success) {
      const next: Record<string, string> = {};
      for (const issue of check.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      throw new Error('Check the highlighted fields.');
    }
    setErrors({});
    if (editing && editing !== 'new') await updateAddress(editing.id, payload);
    else await addAddress(payload);
  };

  const addButton = (
    <Button variant="gold" size="lg" leftIcon={<Plus className="size-4" />} onClick={() => open('new')}>
      Add address
    </Button>
  );

  return (
    <div className="space-y-4">
      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses"
          description="Save an address to check out faster."
          action={addButton}
        />
      ) : (
        <>
          <div className="flex justify-end">{addButton}</div>
          <ul className="grid gap-4 md:grid-cols-2">
            {addresses.map((a) => (
              <li key={a.id} className="surface-card flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand">{humanize(a.label)}</Badge>
                  {a.isDefaultShipping && <Badge>Default shipping</Badge>}
                  {a.isDefaultBilling && <Badge>Default billing</Badge>}
                </div>
                <address className="flex-1 text-sm not-italic leading-relaxed text-fg-secondary">
                  <strong className="block text-fg-primary">{a.fullName}</strong>
                  {a.streetAddress}
                  {a.streetAddress2 ? `, ${a.streetAddress2}` : ''}
                  <br />
                  {a.city}, {a.stateOrProvince} {a.postalCode}
                  <br />
                  {a.countryCode} · {a.phoneNumber}
                </address>
                <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
                  <Button variant="tertiary" size="lg" leftIcon={<Pencil className="size-4" />} onClick={() => open(a)}>
                    Edit
                  </Button>
                  <Button variant="ghost" size="lg" leftIcon={<Trash2 className="size-4" />} onClick={() => setRemoving(a)}>
                    Delete
                  </Button>
                  {!a.isDefaultShipping && (
                    <Button
                      variant="link"
                      loading={pending === `s${a.id}`}
                      onClick={() => void run(`s${a.id}`, () => setDefaultShippingAddress(a.id), 'Default shipping updated')}
                    >
                      Use for shipping
                    </Button>
                  )}
                  {!a.isDefaultBilling && (
                    <Button
                      variant="link"
                      loading={pending === `b${a.id}`}
                      onClick={() => void run(`b${a.id}`, () => setDefaultBillingAddress(a.id), 'Default billing updated')}
                    >
                      Use for billing
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <FormDialog
        open={editing !== null}
        onOpenChange={(v) => !v && setEditing(null)}
        title={editing === 'new' ? 'Add address' : 'Edit address'}
        submitLabel="Save address"
        onSubmit={save}
      >
        <SelectField
          label="Label"
          value={form.label}
          onChange={(v) => setForm((f) => ({ ...f, label: v as AddressLabel }))}
          options={[
            { value: 'home', label: 'Home' },
            { value: 'work', label: 'Work' },
            { value: 'other', label: 'Other' },
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {TEXT_FIELDS.map(([key, label, autoComplete]) => (
            <Input
              key={key}
              label={label}
              autoComplete={autoComplete}
              value={form[key] ?? ''}
              error={errors[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            />
          ))}
        </div>
        <Checkbox
          label="Default shipping address"
          checked={form.isDefaultShipping}
          onCheckedChange={(v) => setForm((f) => ({ ...f, isDefaultShipping: v === true }))}
        />
        <Checkbox
          label="Default billing address"
          checked={form.isDefaultBilling}
          onCheckedChange={(v) => setForm((f) => ({ ...f, isDefaultBilling: v === true }))}
        />
      </FormDialog>

      <FormDialog
        open={removing !== null}
        onOpenChange={(v) => !v && setRemoving(null)}
        title="Delete this address?"
        description={removing ? `${removing.fullName}, ${removing.streetAddress}` : undefined}
        submitLabel="Delete"
        destructive
        onSubmit={() => deleteAddress(removing!.id)}
      />
    </div>
  );
}
