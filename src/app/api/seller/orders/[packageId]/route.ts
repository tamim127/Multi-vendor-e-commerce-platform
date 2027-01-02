import type { NextResponse } from 'next/server';
import { requireSellerAccess } from '@/server/auth/auth-middleware';
import { getSellerPackageDetail } from '@/server/seller/seller-service';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ packageId: string }> }
): Promise<NextResponse> {
  try {
    const requestedSellerId = new URL(request.url).searchParams.get('sellerId');
    const { membership } = await requireSellerAccess(request, requestedSellerId);
    const { packageId } = await context.params;
    return apiSuccess(await getSellerPackageDetail(membership.sellerId, decodeURIComponent(packageId)));
  } catch (error) {
    return handleApiError(request, error, 'GET /api/seller/orders/[packageId]');
  }
}
