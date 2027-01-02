import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ProductDiscoveryPage } from '@/features/catalog-discovery/components/product-discovery-page';
import { PlpSkeleton } from '@/features/catalog-discovery/components/plp-states';

export const metadata: Metadata = {
  title: "Trending | Aureon",
  description: "Products ranked by recent sales and ratings.",
  alternates: { canonical: '/trending' },
};

export default function TrendingPage(): React.JSX.Element {
  return (
    <AppShell>
      <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><PlpSkeleton /></div>}>
        <ProductDiscoveryPage scope={{ sort: 'trending' }} heading={{ title: 'Trending now', description: 'Ranked by units sold in the last 30 days, then by number of ratings.' }} />
      </React.Suspense>
    </AppShell>
  );
}
