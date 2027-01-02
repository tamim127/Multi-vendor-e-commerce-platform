import type { MetadataRoute } from 'next';
import { listCatalogCategories, queryRealCatalog } from '@/server/catalog/catalog-service';
import { listStores } from '@/server/catalog/storefront-service';

export const dynamic = 'force-dynamic';

const base = process.env['NEXT_PUBLIC_APP_URL'] || 'http://localhost:3000';

const STATIC_PATHS = [
  '', '/products', '/categories', '/deals', '/trending', '/new-arrivals', '/brands', '/stores',
  '/about', '/careers', '/press', '/sustainability', '/help', '/contact', '/affiliate', '/wholesale',
  '/prime', '/shipping', '/returns', '/orders/track', '/privacy', '/terms', '/cookies', '/compliance',
  '/security',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls = STATIC_PATHS.map((path) => ({ url: `${base}${path}` }));
  try {
    const [categories, stores, products] = await Promise.all([
      listCatalogCategories({ asTree: false }),
      listStores({ page: 1, limit: 100 }),
      queryRealCatalog({ page: 1, limit: 100, sort: 'newest', currency: 'USD' }),
    ]);
    urls.push(
      ...categories.data.map((c) => ({ url: `${base}/categories/${c.slug}` })),
      ...stores.stores.map((s) => ({ url: `${base}/store/${s['slug']}` })),
      ...products.products.map((p) => ({ url: `${base}/products/${p.slug}` }))
    );
    for (let page = 2; page <= Math.min(products.totalPages, 50); page++) {
      const next = await queryRealCatalog({ page, limit: 100, sort: 'newest', currency: 'USD' });
      urls.push(...next.products.map((p) => ({ url: `${base}/products/${p.slug}` })));
    }
  } catch {
    // Database unavailable: still publish the static routes.
  }
  return urls;
}
