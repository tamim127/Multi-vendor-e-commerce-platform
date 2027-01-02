import { NextResponse } from 'next/server';
import { queryRealCatalog, type CatalogQuery } from '@/server/catalog/catalog-service';
import { enforceRateLimit } from '@/server/security/rate-limiter';
import { applySecurityHeaders } from '@/server/security/headers';
import { handleApiError } from '@/server/security/http';
import type { CurrencyCode } from '@/domains/catalog/types/pricing';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const rate = await enforceRateLimit(request, { name: 'catalog_products', maxRequests: 120, windowSeconds: 60 });
    const { searchParams } = new URL(request.url);
    const brands = searchParams.getAll('brand');
    const inStock = searchParams.get('inStock') === 'true';

    const query: CatalogQuery = {
      sellerSlug: searchParams.get('seller') || undefined,
      dealsOnly: searchParams.get('deals') === 'true',
      query: searchParams.get('q') || searchParams.get('query') || undefined,
      categorySlug: searchParams.get('category') || undefined,
      brandSlugs: brands.length > 0 ? brands : undefined,
      minPriceMinor: searchParams.get('minPrice') ? Math.round(Number(searchParams.get('minPrice')) * 100) : undefined,
      maxPriceMinor: searchParams.get('maxPrice') ? Math.round(Number(searchParams.get('maxPrice')) * 100) : undefined,
      minRating: searchParams.get('rating') ? Number(searchParams.get('rating')) : undefined,
      inventoryStates: inStock ? ['in_stock'] : undefined,
      sort: (searchParams.get('sort') as CatalogQuery['sort']) || 'relevance',
      page: searchParams.get('page') ? Math.max(1, parseInt(searchParams.get('page') || '1', 10)) : 1,
      limit: searchParams.get('limit') ? Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '24', 10))) : 24,
      currency: (searchParams.get('currency') as CurrencyCode) || 'USD',
    };

    const result = await queryRealCatalog(query);

    const response = NextResponse.json({
      success: true,
      data: result.products,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        facets: result.facets,
      },
    });

    response.headers.set('X-RateLimit-Limit', String(rate.limit));
    response.headers.set('X-RateLimit-Remaining', String(rate.remaining));
    response.headers.set('X-RateLimit-Reset', String(rate.resetSeconds));
    response.headers.set('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return applySecurityHeaders(response);
  } catch (error) {
    return handleApiError(request, error, 'GET /api/catalog/products');
  }
}
