import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ProductDiscoveryPage } from '@/features/catalog-discovery/components/product-discovery-page';
import { PlpSkeleton } from '@/features/catalog-discovery/components/plp-states';
import { getCategoryBySlug } from '@/server/catalog/storefront-service';
import { NotFoundError } from '@/server/security/http';

interface CategoryNode {
  id: string;
  slug: string;
  name: { en: string };
  description?: { en?: string };
}

interface CategoryData {
  category: CategoryNode;
  children: CategoryNode[];
}

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

/** The last path segment names the category; earlier ones are only for readability. */
async function loadCategory(params: PageProps['params']) {
  const { slug } = await params;
  try {
    return (await getCategoryBySlug(slug[slug.length - 1] ?? '')) as unknown as CategoryData;
  } catch (error) {
    if (error instanceof NotFoundError) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const data = await loadCategory(params);
  if (!data) return { title: 'Category not found | Aureon' };
  const name = data.category.name.en;
  return {
    title: `${name} | Aureon`,
    description: data.category.description?.en || `Shop ${name} on Aureon.`,
    alternates: { canonical: `/categories/${data.category.slug}` },
  };
}

export default async function CategoryPage({ params }: PageProps): Promise<React.JSX.Element> {
  const data = await loadCategory(params);
  if (!data) notFound();

  return (
    <AppShell>
      {data.children.length > 0 && (
        <nav aria-label="Subcategories" className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pt-6 sm:px-6 lg:px-8">
          {data.children.map((child) => (
            <Link
              key={child.id}
              href={`/categories/${child.slug}`}
              className="rounded-full border border-border-default bg-surface px-4 py-2 text-xs font-semibold text-fg-secondary transition-colors hover:border-accent hover:text-primary"
            >
              {child.name.en}
            </Link>
          ))}
        </nav>
      )}
      <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8"><PlpSkeleton /></div>}>
        <ProductDiscoveryPage key={data.category.slug} scope={{ categorySlug: data.category.slug }} />
      </React.Suspense>
    </AppShell>
  );
}
