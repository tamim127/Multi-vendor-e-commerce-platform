import type { NextResponse } from 'next/server';
import { queryRealCatalog } from '@/server/catalog/catalog-service';
import { parsePaging } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const categorySlug = new URL(request.url).searchParams.get('category') || undefined;
    const result = await queryRealCatalog({ ...parsePaging(request), categorySlug, sort: 'newest' });
    return apiSuccess(result.products, {
      meta: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
    });
  } catch (error) {
    return handleApiError(request, error, 'GET /api/catalog/new-arrivals');
  }
}
