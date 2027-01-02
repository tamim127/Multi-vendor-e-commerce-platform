import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { HomeView, type HomeViewProps } from '@/features/home/home-view';
import { queryRealCatalog, type CatalogQuery } from '@/server/catalog/catalog-service';
import { listStores } from '@/server/catalog/storefront-service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Aureon | Multi-store marketplace',
  description: 'Shop products from independent stores with one cart and one checkout.',
  alternates: { canonical: '/' },
};

const rail = (extra: Partial<CatalogQuery>) =>
  queryRealCatalog({ page: 1, limit: 4, currency: 'USD', ...extra })
    .then((r) => r.products)
    .catch(() => []);

export default async function HomePage(): Promise<React.JSX.Element> {
  const [trending, arrivals, deals, stores] = await Promise.all([
    rail({ sort: 'trending' as CatalogQuery['sort'] }),
    rail({ sort: 'newest' }),
    rail({ sort: 'discount_desc', dealsOnly: true }),
    listStores({ page: 1, limit: 4 })
      .then((r) => r.stores as unknown as HomeViewProps['stores'])
      .catch(() => []),
  ]);

  return (
    <AppShell>
      <HomeView trending={trending} arrivals={arrivals} deals={deals} stores={stores} />
    </AppShell>
  );
}
