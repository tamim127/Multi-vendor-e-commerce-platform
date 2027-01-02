import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/server/auth/auth-middleware';
import { getPersistedCart } from '@/server/commerce/cart-service';
import { computeDiscounts } from '@/server/commerce/pricing';
import { enforceRateLimit, parseBody } from '@/server/commerce/public-request';
import { createMoney } from '@/domains/catalog/utils/money';
import { getDbPool } from '@/server/db/client';
import { apiSuccess, handleApiError, ValidationError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const Schema = z.object({ code: z.string().trim().min(2).max(64) });

export async function POST(request: Request): Promise<NextResponse> {
  try {
    // Low limit so codes cannot be guessed in bulk
    const auth = await requireAuth(request);
    await enforceRateLimit(request, 'coupon_validate', 15, 60, auth.customer.id);
    const { code } = await parseBody(request, Schema);
    const { cart } = await getPersistedCart({ customerId: auth.customer.id });
    if (cart.items.length === 0) throw new ValidationError('Your cart is empty.');

    const result = await computeDiscounts(getDbPool(), {
      lines: cart.items.map((i) => ({ productId: i.productId, lineTotalMinor: i.lineTotal.amountMinor })),
      customerId: auth.customer.id,
      currency: cart.currency,
      couponCode: code,
    });

    return apiSuccess({
      code: result.coupon!.code,
      couponDiscount: createMoney(result.couponDiscountMinor, cart.currency),
      promotionDiscount: createMoney(result.promotionDiscountMinor, cart.currency),
      discountTotal: createMoney(result.discountTotalMinor, cart.currency),
    });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/coupons/validate');
  }
}
