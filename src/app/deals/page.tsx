import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ProductDiscoveryPage } from '@/features/catalog-discovery/components/product-discovery-page';
import { PlpSkeleton } from '@/features/catalog-discovery/components/plp-states';

export const metadata: Metadata = {
  title: "Deals | Aureon",
  description: "Products currently discounted on Aureon.",
  alternates: { canonical: '/deals' },
};

export default function DealsPage(): React.JSX.Element {
  return (
    <AppShell>
      <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><PlpSkeleton /></div>}>
        <ProductDiscoveryPage scope={{ deals: true, sort: 'discount_desc' }} heading={{ title: 'Deals', description: 'Products with a current discount. Promotions are applied automatically at checkout.' }} />
      </React.Suspense>
    </AppShell>
  );
}
