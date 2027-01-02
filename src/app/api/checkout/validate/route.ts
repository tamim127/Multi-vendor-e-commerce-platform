import type { NextResponse } from 'next/server';
import { CheckoutFormSchema } from '@/domains/checkout/schemas/checkout.schema';
import { createMoney } from '@/domains/catalog/utils/money';
import { requireAuth } from '@/server/auth/auth-middleware';
import { getPersistedCart } from '@/server/commerce/cart-service';
import { computeDiscounts, EXPRESS_FEE_PER_PACKAGE_MINOR, TAX_RATE } from '@/server/commerce/pricing';
import { getDbPool } from '@/server/db/client';
import { enforceRateLimit } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError, readJsonBody, ValidationError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const auth = await requireAuth(request);
    // Bounds coupon guessing through this endpoint
    await enforceRateLimit(request, 'checkout_validate', 30, 60, auth.customer.id);
    const body = await readJsonBody(request, 32768);
    const parsed = CheckoutFormSchema.safeParse(body);

    if (!parsed.success) {
      throw new ValidationError('Validation failed for checkout fields', parsed.error.flatten().fieldErrors);
    }

    const { cart } = await getPersistedCart({ customerId: auth.customer.id });
    if (cart.items.length === 0) {
      throw new ValidationError('Active cart is empty. Add items before validating checkout.');
    }

    const { contact, shipping, deliveryMethod } = parsed.data;
    const isExpress = deliveryMethod === 'express';
    const estimatedDays = isExpress ? '1-2 business days' : '3-5 business days';
    const expressFeeMinor = isExpress ? cart.sellerGroups.length * EXPRESS_FEE_PER_PACKAGE_MINOR : 0;
    const shippingAmountMinor = cart.shippingTotal.amountMinor + expressFeeMinor;
    const couponCode = (body as { couponCode?: unknown }).couponCode;
    const discounts = await computeDiscounts(getDbPool(), {
      lines: cart.items.map((i) => ({ productId: i.productId, lineTotalMinor: i.lineTotal.amountMinor })),
      customerId: auth.customer.id,
      currency: cart.currency,
      couponCode: typeof couponCode === 'string' ? couponCode : null,
    });
    const taxAmountMinor = Math.round((cart.subtotal.amountMinor - discounts.discountTotalMinor) * TAX_RATE);
    const grandTotalMinor =
      cart.subtotal.amountMinor - discounts.discountTotalMinor + shippingAmountMinor + taxAmountMinor;

    return apiSuccess({
      isValid: true,
      contact,
      shipping,
      deliveryMethod,
      estimatedDays,
      itemsSubtotal: cart.subtotal,
      promotionDiscount: createMoney(discounts.promotionDiscountMinor, cart.currency),
      couponDiscount: createMoney(discounts.couponDiscountMinor, cart.currency),
      discountTotal: createMoney(discounts.discountTotalMinor, cart.currency),
      couponCode: discounts.coupon?.code ?? null,
      shippingFee: createMoney(shippingAmountMinor, cart.currency),
      taxTotal: createMoney(taxAmountMinor, cart.currency),
      grandTotal: createMoney(grandTotalMinor, cart.currency),
      taxRatePercent: TAX_RATE * 100,
      currency: cart.currency,
      packageCount: cart.sellerGroups.length,
    });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/checkout/validate');
  }
}
