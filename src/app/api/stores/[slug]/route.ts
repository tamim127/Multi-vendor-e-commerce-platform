import type { NextResponse } from 'next/server';
import { queryRealCatalog, type CatalogQuery } from '@/server/catalog/catalog-service';
import { getStore } from '@/server/catalog/storefront-service';
import { parsePaging } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }): Promise<NextResponse> {
  try {
    const { slug } = await context.params;
    const store = await getStore(slug);
    const params = new URL(request.url).searchParams;
    const result = await queryRealCatalog({
      ...parsePaging(request),
      sellerSlug: store['slug'],
      query: params.get('q') || undefined,
      sort: (params.get('sort') as CatalogQuery['sort']) || 'relevance',
    });
    return apiSuccess(
      { store, products: result.products },
      { meta: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages } }
    );
  } catch (error) {
    return handleApiError(request, error, 'GET /api/stores/[slug]');
  }
}
