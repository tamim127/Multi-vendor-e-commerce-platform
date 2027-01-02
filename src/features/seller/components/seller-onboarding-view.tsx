'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '@/features/auth/context/auth-context';
import { Container } from '@/components/layout/container/container';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Input } from '@/components/ui/input/input';
import { EmptyState, PageHeader, SkeletonPage } from '@/components/ui/page/page';
import { Textarea } from '@/components/ui/textarea/textarea';
import { api, errorMessage } from '@/features/console/api';
import { Notice, Panel } from '@/features/console/ui';

const STEPS = [
  'Send your application with your store and business details.',
  'Our team reviews it. You can edit your store profile while you wait.',
  'Once approved, create listings and ship your first orders.',
];

const BLANK = {
  storeName: '',
  storeSlug: '',
  storeDescription: '',
  legalName: '',
  registrationNumber: '',
  taxId: '',
  country: 'US',
  address: '',
  phone: '',
};

const slugify = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export function SellerOnboardingView(): React.JSX.Element {
  const { customer, isAuthenticated, isLoading, refreshSession } = useAuth();
  const [form, setForm] = React.useState(BLANK);
  const [slugEdited, setSlugEdited] = React.useState(false);
  const [agreed, setAgreed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const store = customer?.sellerMemberships?.[0];

  const field = (key: keyof typeof BLANK) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = slugify(form.storeSlug);
    if (form.storeName.trim().length < 2 || slug.length < 2) return setError('Enter a store name and address.');
    if (form.storeDescription.trim().length < 10) return setError('Describe your store in at least 10 characters.');
    if (!agreed) return setError('Accept the terms to continue.');
    setBusy(true);
    setError(null);
    try {
      const { storeName, storeDescription, ...business } = form;
      delete (business as Partial<typeof business>).storeSlug;
      await api('/api/seller/apply', {
        method: 'POST',
        body: {
          storeName: storeName.trim(),
          storeSlug: slug,
          storeDescription: storeDescription.trim(),
          businessInfo: business,
        },
      });
      await refreshSession();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <SkeletonPage />;

  return (
    <Container size="standard" className="py-8 md:py-12">
      <PageHeader
        eyebrow="Sell on Aureon"
        title="Open your store"
        description="Reach buyers across the marketplace. Every store is reviewed before it can sell."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {!isAuthenticated ? (
          <EmptyState
            title="Sign in to apply"
            description="Your store is linked to your Aureon account."
            action={
              <>
                <Button asChild variant="gold">
                  <Link href="/login?redirect=/seller/register">Sign in</Link>
                </Button>
                <Button asChild variant="tertiary">
                  <Link href="/register?redirect=/seller/register">Create an account</Link>
                </Button>
              </>
            }
          />
        ) : store ? (
          <EmptyState
            icon={store.sellerStatus === 'approved' ? CheckCircle2 : Clock}
            title={
              store.sellerStatus === 'approved'
                ? `${store.sellerName} is approved`
                : `${store.sellerName} is ${store.sellerStatus.replace(/_/g, ' ')}`
            }
            description={
              store.sellerStatus === 'approved'
                ? 'You can list products and fulfil orders.'
                : 'We have your application. This page shows its current status.'
            }
            action={
              <Button asChild variant="gold">
                <Link href="/seller">Open seller console</Link>
              </Button>
            }
          />
        ) : (
          <Panel title="Application">
            <form onSubmit={submit} className="space-y-4" noValidate>
              {error && <Notice tone="destructive">{error}</Notice>}
              <Input
                label="Store name"
                required
                value={form.storeName}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    storeName: e.target.value,
                    storeSlug: slugEdited ? f.storeSlug : slugify(e.target.value),
                  }))
                }
              />
              <Input
                label="Store address"
                required
                description={`Your store will be at /store/${slugify(form.storeSlug) || 'your-store'}`}
                value={form.storeSlug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setForm((f) => ({ ...f, storeSlug: e.target.value }));
                }}
              />
              <Textarea label="What do you sell?" required maxLength={1000} {...field('storeDescription')} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Legal business name" {...field('legalName')} />
                <Input label="Registration number" {...field('registrationNumber')} />
                <Input label="Tax ID" {...field('taxId')} />
                <Input label="Country code" maxLength={2} {...field('country')} />
                <Input label="Business address" {...field('address')} />
                <Input label="Business phone" type="tel" {...field('phone')} />
              </div>
              <Checkbox
                label="I accept the marketplace terms and commission on sales"
                checked={agreed}
                onCheckedChange={(v) => setAgreed(v === true)}
              />
              <Button type="submit" variant="gold" size="xl" loading={busy}>
                Send application
              </Button>
            </form>
          </Panel>
        )}
        <Panel title="How it works">
          <ol className="space-y-4 text-sm text-fg-secondary">
            {STEPS.map((text, i) => (
              <li key={text} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
                  {i + 1}
                </span>
                <span className="pt-1">{text}</span>
              </li>
            ))}
          </ol>
          <Link href="/terms" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
            Read the terms
          </Link>
        </Panel>
      </div>
    </Container>
  );
}
