import type { NextResponse } from 'next/server';
import { getPaymentProvider } from '@/server/commerce/payment/provider';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const provider = getPaymentProvider();
    return apiSuccess({
      enabled: Boolean(provider),
      provider: provider?.name ?? null,
      testMode: provider?.testMode ?? false,
    });
  } catch (error) {
    return handleApiError(request, error, 'GET /api/checkout/payment-config');
  }
}
