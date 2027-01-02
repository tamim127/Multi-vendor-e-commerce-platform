import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Star, Store } from 'lucide-react';
import { AppShell } from '@/components/layout/shell/app-shell';
import { Stagger } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button/button';
import { EmptyState, PageHeader } from '@/components/ui/page/page';
import { listStores } from '@/server/catalog/storefront-service';

interface StoreRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  isVerified: boolean;
  productCount: number;
  rating: { average: number; count: number };
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Stores | Aureon',
  description: 'Browse the approved stores selling on Aureon.',
  alternates: { canonical: '/stores' },
};

export default async function StoresPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}): Promise<React.JSX.Element> {
  const sp = await searchParams;
  const q = sp.q?.slice(0, 100) ?? '';
  const page = Math.max(1, Number(sp.page) || 1);
  const limit = 24;
  const result = await listStores({ q, page, limit });
  const stores = result.stores as unknown as StoreRow[];
  const { total } = result;
  const pages = Math.max(1, Math.ceil(total / limit));
  const href = (n: number) => `/stores?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Stores"
          description="Every store listed here has been approved to sell on Aureon."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Stores' }]}
          actions={
            <form action="/stores" className="flex gap-2">
              <input
                type="search"
                name="q"
                defaultValue={q}
                aria-label="Search stores"
                placeholder="Search stores"
                className="h-10 w-52 rounded-full border border-border-default bg-surface px-4 text-sm text-fg-primary"
              />
              <Button type="submit">Search</Button>
            </form>
          }
        />
        {stores.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No stores found"
            description={q ? `Nothing matches "${q}".` : 'No stores are listed yet.'}
            action={q ? <Button asChild><Link href="/stores">Show all stores</Link></Button> : undefined}
          />
        ) : (
          <Stagger className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {stores.map((s) => (
              <Link
                key={s.id}
                href={`/store/${s.slug}`}
                className="surface-card group flex flex-col gap-3 p-6 transition-all hover:-translate-y-1 hover:border-accent hover:shadow-lg"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-primary">
                    <Store className="size-5" />
                  </span>
                  {s.isVerified && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-fg-secondary">
                      <BadgeCheck className="size-4 text-success" /> Verified
                    </span>
                  )}
                </span>
                <h2 className="text-lg font-semibold text-fg-primary group-hover:text-primary">{s.name}</h2>
                <p className="line-clamp-2 text-sm text-fg-muted">{s.tagline || s.description}</p>
                <span className="mt-auto flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-fg-secondary">
                  <span>{s.productCount} products</span>
                  {s.rating.count > 0 && (
                    <span className="flex items-center gap-1">
                      <Star className="size-3.5 text-primary" /> {s.rating.average.toFixed(1)}
                    </span>
                  )}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
                </span>
              </Link>
            ))}
          </Stagger>
        )}
        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4 text-sm">
            {page > 1 && <Link className="font-semibold text-primary" href={href(page - 1)}>Previous</Link>}
            <span className="text-fg-muted">Page {page} of {pages}</span>
            {page < pages && <Link className="font-semibold text-primary" href={href(page + 1)}>Next</Link>}
          </nav>
        )}
      </div>
    </AppShell>
  );
}
