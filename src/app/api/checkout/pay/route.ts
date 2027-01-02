import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/server/auth/auth-middleware';
import { payOrder } from '@/server/commerce/payment/payment-service';
import { enforceRateLimit, parseBody } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const PaySchema = z.object({
  orderId: z.string().min(5).max(64),
  testOutcome: z.enum(['succeed', 'decline']).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const auth = await requireAuth(request);
    await enforceRateLimit(request, 'checkout_pay', 10, 60, auth.customer.id);
    const { orderId, testOutcome } = await parseBody(request, PaySchema);
    return apiSuccess(await payOrder(auth.customer.id, orderId, testOutcome));
  } catch (error) {
    return handleApiError(request, error, 'POST /api/checkout/pay');
  }
}
