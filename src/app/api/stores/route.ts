import type { NextResponse } from 'next/server';
import { listStores } from '@/server/catalog/storefront-service';
import { parsePaging } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const paging = parsePaging(request);
    const q = new URL(request.url).searchParams.get('q') || undefined;
    const { stores, total } = await listStores({ ...paging, q });
    return apiSuccess(stores, {
      meta: { ...paging, total, totalPages: Math.ceil(total / paging.limit) || 1 },
    });
  } catch (error) {
    return handleApiError(request, error, 'GET /api/stores');
  }
}
