'use client';

import * as React from 'react';
import Link from 'next/link';
import { useAuth } from '@/features/auth';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { toast } from '@/components/ui/toast/toast-store';
import { Notice, Panel, StatusBadge } from '@/features/console/ui';

export function ProfilePageView(): React.JSX.Element {
  const { customer, updateProfile } = useAuth();
  const [firstName, setFirstName] = React.useState(customer?.firstName ?? '');
  const [lastName, setLastName] = React.useState(customer?.lastName ?? '');
  const [phoneNumber, setPhoneNumber] = React.useState(customer?.phoneNumber ?? '');
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const result = await updateProfile({ firstName, lastName, phoneNumber });
    setSaving(false);
    if (result.success) toast({ title: 'Profile saved', variant: 'success' });
    else setError(result.error ?? 'Could not save your profile.');
  };

  return (
    <Panel title="Personal details">
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice tone="destructive">{error}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          <Input label="Last name" required value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </div>
        <Input
          label="Email address"
          value={customer?.email ?? ''}
          readOnly
          description="Your sign-in email cannot be changed here."
        />
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge
            status={customer?.emailVerified ? 'success' : 'pending'}
            label={customer?.emailVerified ? 'Email verified' : 'Email not verified'}
          />
          {!customer?.emailVerified && (
            <Link href="/verify-email" className="text-sm font-semibold text-primary hover:underline">
              Verify email
            </Link>
          )}
        </div>
        <Input label="Phone (optional)" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
        <Button type="submit" variant="gold" size="lg" loading={saving}>
          Save changes
        </Button>
      </form>
    </Panel>
  );
}
