import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, parseBody, requireJsonContentType } from '@/server/commerce/public-request';
import { trackOrder } from '@/server/commerce/tracking-service';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const TrackSchema = z.object({
  orderId: z.string().trim().min(5).max(64),
  email: z.string().trim().email().max(255),
});

// POST, so the email never appears in a URL or access log
export async function POST(request: Request): Promise<NextResponse> {
  try {
    await enforceRateLimit(request, 'order_tracking', 10);
    requireJsonContentType(request);
    const { orderId, email } = await parseBody(request, TrackSchema);
    return apiSuccess(await trackOrder(orderId, email));
  } catch (error) {
    return handleApiError(request, error, 'POST /api/order-tracking');
  }
}
