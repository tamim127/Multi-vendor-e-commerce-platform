import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ProductDiscoveryPage } from '@/features/catalog-discovery/components/product-discovery-page';
import { PlpSkeleton } from '@/features/catalog-discovery/components/plp-states';

export const metadata: Metadata = {
  title: "Search | Aureon",
  description: "Search products, brands and stores on Aureon.",
  alternates: { canonical: '/search' },
};

// Rendered per request: the prerendered shell failed to hydrate when the URL carried a query.
export const dynamic = 'force-dynamic';

export default function SearchRoutePage(): React.JSX.Element {
  return (
    <AppShell>
      <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><PlpSkeleton /></div>}>
        <ProductDiscoveryPage />
      </React.Suspense>
    </AppShell>
  );
}
