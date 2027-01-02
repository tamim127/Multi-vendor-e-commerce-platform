import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BadgeCheck, Star } from 'lucide-react';
import { AppShell } from '@/components/layout/shell/app-shell';
import { PageHeader } from '@/components/ui/page/page';
import { ProductDiscoveryPage } from '@/features/catalog-discovery/components/product-discovery-page';
import { PlpSkeleton } from '@/features/catalog-discovery/components/plp-states';
import { getStore } from '@/server/catalog/storefront-service';
import { NotFoundError } from '@/server/security/http';

interface StoreRow {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  isVerified: boolean;
  rating: { average: number; count: number };
  country: string | null;
  productCount: number;
  joinedAt: string;
}

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function loadStore(params: PageProps['params']) {
  const { slug } = await params;
  try {
    return (await getStore(slug)) as unknown as StoreRow;
  } catch (error) {
    if (error instanceof NotFoundError) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const store = await loadStore(params);
  if (!store) return { title: 'Store not found | Aureon' };
  return {
    title: `${store.name} | Aureon`,
    description: store.tagline || store.description || `Products sold by ${store.name}.`,
    alternates: { canonical: `/store/${store.slug}` },
  };
}

export default async function StorefrontPage({ params }: PageProps): Promise<React.JSX.Element> {
  const store = await loadStore(params);
  if (!store) notFound();

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="Store"
          title={store.name}
          description={store.description || store.tagline || undefined}
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Stores', href: '/stores' }, { label: store.name }]}
        />
        <ul className="surface-card flex flex-wrap gap-x-8 gap-y-2 p-4 text-sm text-fg-secondary">
          {store.isVerified && (
            <li className="flex items-center gap-1.5">
              <BadgeCheck className="size-4 text-success" /> Verified store
            </li>
          )}
          {store.rating.count > 0 && (
            <li className="flex items-center gap-1.5">
              <Star className="size-4 text-primary" /> {store.rating.average.toFixed(1)} ({store.rating.count} ratings)
            </li>
          )}
          <li>{store.productCount} products</li>
          {store.country && <li>Based in {store.country}</li>}
          <li>Joined {new Date(store.joinedAt).getFullYear()}</li>
        </ul>
      </div>
      <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><PlpSkeleton /></div>}>
        <ProductDiscoveryPage scope={{ sellerSlug: store.slug }} hideHeader />
      </React.Suspense>
    </AppShell>
  );
}
