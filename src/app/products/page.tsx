import * as React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ProductDiscoveryPage } from '@/features/catalog-discovery/components/product-discovery-page';
import { PlpSkeleton } from '@/features/catalog-discovery/components/plp-states';

export const metadata: Metadata = {
  title: "All products | Aureon",
  description: "Browse products by category, brand, price and rating.",
  alternates: { canonical: '/products' },
};

export default async function ProductsRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ deals?: string }>;
}): Promise<React.JSX.Element> {
  if ((await searchParams).deals === 'true') redirect('/deals');
  return (
    <AppShell>
      <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><PlpSkeleton /></div>}>
        <ProductDiscoveryPage />
      </React.Suspense>
    </AppShell>
  );
}
