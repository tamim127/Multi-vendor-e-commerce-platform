import type { NextResponse } from 'next/server';
import { getDeals } from '@/server/catalog/storefront-service';
import { parsePaging } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const category = new URL(request.url).searchParams.get('category') || undefined;
    return apiSuccess(await getDeals({ ...parsePaging(request), category }));
  } catch (error) {
    return handleApiError(request, error, 'GET /api/deals');
  }
}
