import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, BadgeCheck } from 'lucide-react';
import { AppShell } from '@/components/layout/shell/app-shell';
import { Stagger } from '@/components/motion/reveal';
import { EmptyState, PageHeader } from '@/components/ui/page/page';
import { listCatalogBrands } from '@/server/catalog/catalog-service';

interface BrandRow {
  id: string;
  slug: string;
  name: string;
  isVerified: boolean;
  productCount: number;
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Brands | Aureon',
  description: 'Shop products by brand.',
  alternates: { canonical: '/brands' },
};

export default async function BrandsPage(): Promise<React.JSX.Element> {
  const brands = ((await listCatalogBrands()) as unknown as BrandRow[]).filter((b) => b.productCount > 0);

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Brands"
          description="Pick a brand to see everything listed under it."
          breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Brands' }]}
        />
        {brands.length === 0 ? (
          <EmptyState icon={Award} title="No brands listed yet" />
        ) : (
          <Stagger each={0.02} className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {brands.map((b) => (
              <Link
                key={b.id}
                href={`/products?brands=${encodeURIComponent(b.slug)}`}
                className="surface-card flex flex-col gap-1 p-5 transition-all hover:-translate-y-1 hover:border-accent hover:shadow-lg"
              >
                <span className="flex items-center gap-1.5 font-semibold text-fg-primary">
                  {b.name}
                  {b.isVerified && <BadgeCheck className="size-4 text-success" aria-label="Verified brand" />}
                </span>
                <span className="text-xs text-fg-muted">{b.productCount} products</span>
              </Link>
            ))}
          </Stagger>
        )}
      </div>
    </AppShell>
  );
}
