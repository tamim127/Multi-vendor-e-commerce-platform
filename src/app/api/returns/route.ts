import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/server/auth/auth-middleware';
import { enforceRateLimit, parseBody } from '@/server/commerce/public-request';
import {
  createReturnRequest,
  getReturnEligibility,
  listCustomerReturnsAndRefunds,
} from '@/server/commerce/returns-service';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const CreateReturnSchema = z.object({
  orderId: z.string().min(5).max(64),
  reason: z.string().trim().min(5).max(1000),
  items: z
    .array(z.object({ orderItemId: z.string().min(3).max(64), quantity: z.number().int().min(1).max(99) }))
    .min(1)
    .max(50),
});

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const auth = await requireAuth(request);
    const orderId = new URL(request.url).searchParams.get('orderId');
    return apiSuccess(
      orderId
        ? await getReturnEligibility(auth.customer.id, orderId)
        : await listCustomerReturnsAndRefunds(auth.customer.id)
    );
  } catch (error) {
    return handleApiError(request, error, 'GET /api/returns');
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const auth = await requireAuth(request);
    await enforceRateLimit(request, 'returns_create', 10, 60, auth.customer.id);
    const input = await parseBody(request, CreateReturnSchema);
    return apiSuccess(await createReturnRequest(auth.customer.id, input), { status: 201 });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/returns');
  }
}
