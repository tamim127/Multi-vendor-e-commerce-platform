'use client';

import * as React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { Textarea } from '@/components/ui/textarea/textarea';
import { toast } from '@/components/ui/toast/toast-store';
import { api, errorMessage, useApi } from '@/features/console/api';
import { Facts, Notice, Panel, QueryView, StatusBadge } from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';

interface Profile {
  name: string;
  slug: string;
  email: string;
  status: string;
  tagline: string;
  description: string;
  businessLegalName: string;
  country: string;
  contactPhone: string;
}

function ProfileForm({ profile, path, onSaved }: { profile: Profile; path: string; onSaved: () => Promise<void> }) {
  const [form, setForm] = React.useState({
    name: profile.name,
    tagline: profile.tagline,
    description: profile.description,
    contactPhone: profile.contactPhone,
    logoUrl: '',
    bannerUrl: '',
  });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api(path, {
        method: 'PUT',
        body: { ...form, logoUrl: form.logoUrl.trim() || undefined, bannerUrl: form.bannerUrl.trim() || undefined },
      });
      toast({ title: 'Store saved', variant: 'success' });
      await onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Notice tone="destructive">{error}</Notice>}
      <Input label="Store name" required minLength={2} value={form.name} onChange={set('name')} />
      <Input label="Tagline" maxLength={500} value={form.tagline} onChange={set('tagline')} />
      <Textarea label="Description" maxLength={4000} value={form.description} onChange={set('description')} />
      <Input label="Support phone" type="tel" value={form.contactPhone} onChange={set('contactPhone')} />
      <Input label="New logo image URL" type="url" description="Leave empty to keep the current logo." value={form.logoUrl} onChange={set('logoUrl')} />
      <Input label="New banner image URL" type="url" description="Leave empty to keep the current banner." value={form.bannerUrl} onChange={set('bannerUrl')} />
      <Button type="submit" variant="gold" size="lg" loading={saving}>
        Save store
      </Button>
    </form>
  );
}

export function SellerStoreView(): React.JSX.Element {
  const { apiPath } = useActiveStore();
  const path = apiPath('/api/seller/profile');
  const query = useApi<Profile>(path);

  return (
    <QueryView query={query}>
      {(profile) => (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title="Storefront branding and identity">
            <ProfileForm profile={profile} path={path!} onSaved={query.reload} />
          </Panel>
          <Panel title="Account">
            <Facts
              items={[
                ['Status', <StatusBadge key="s" status={profile.status} />],
                ['Store address', `/store/${profile.slug}`],
                ['Legal name', profile.businessLegalName],
                ['Email', profile.email],
                ['Country', profile.country],
              ]}
            />
            {profile.status === 'approved' && (
              <Button asChild variant="tertiary" size="lg" className="mt-4 w-full">
                <Link href={`/store/${profile.slug}`}>
                  View public store <ExternalLink className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            )}
          </Panel>
        </div>
      )}
    </QueryView>
  );
}
