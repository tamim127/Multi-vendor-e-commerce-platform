import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSellerAccess } from '@/server/auth/auth-middleware';
import { parseBody } from '@/server/commerce/public-request';
import { updateSellerOfferPrice } from '@/server/seller/seller-service';
import { apiSuccess, handleApiError, ValidationError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const PriceSchema = z.object({
  priceMinor: z.number().int().positive().max(1_000_000_000).optional(),
  compareAtPriceMinor: z.number().int().positive().max(1_000_000_000).nullable().optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ offerId: string }> }): Promise<NextResponse> {
  try {
    const requestedSellerId = new URL(request.url).searchParams.get('sellerId');
    const { auth, membership } = await requireSellerAccess(request, requestedSellerId, { requireApproved: true });
    const { offerId } = await context.params;
    const input = await parseBody(request, PriceSchema);
    if (input.priceMinor === undefined && input.compareAtPriceMinor === undefined) {
      throw new ValidationError('Provide priceMinor or compareAtPriceMinor.');
    }
    return apiSuccess(await updateSellerOfferPrice(membership.sellerId, auth.customer.id, offerId, input));
  } catch (error) {
    return handleApiError(request, error, 'PATCH /api/seller/products/[offerId]');
  }
}
