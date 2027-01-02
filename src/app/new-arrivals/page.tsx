import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ProductDiscoveryPage } from '@/features/catalog-discovery/components/product-discovery-page';
import { PlpSkeleton } from '@/features/catalog-discovery/components/plp-states';

export const metadata: Metadata = {
  title: "New arrivals | Aureon",
  description: "The newest products on Aureon.",
  alternates: { canonical: '/new-arrivals' },
};

export default function NewArrivalsPage(): React.JSX.Element {
  return (
    <AppShell>
      <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><PlpSkeleton /></div>}>
        <ProductDiscoveryPage scope={{ sort: 'newest' }} heading={{ title: 'New arrivals', description: 'The most recently listed products, newest first.' }} />
      </React.Suspense>
    </AppShell>
  );
}
