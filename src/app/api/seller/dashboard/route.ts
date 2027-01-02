import type { NextResponse } from 'next/server';
import { requireSellerAccess } from '@/server/auth/auth-middleware';
import { getSellerDashboard } from '@/server/seller/seller-service';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const requestedSellerId = new URL(request.url).searchParams.get('sellerId');
    const { membership } = await requireSellerAccess(request, requestedSellerId);
    return apiSuccess(await getSellerDashboard(membership.sellerId));
  } catch (error) {
    return handleApiError(request, error, 'GET /api/seller/dashboard');
  }
}
