import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthContext, requireAuth } from '@/server/auth/auth-middleware';
import { enforceRateLimit, parseBody, parsePaging } from '@/server/commerce/public-request';
import { createReview, listProductReviews, updateOwnReview } from '@/server/commerce/reviews-service';
import { apiSuccess, handleApiError, ValidationError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const fields = {
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(255),
  comment: z.string().trim().min(10).max(4000),
};
const CreateSchema = z.object({ productId: z.string().min(1).max(255), ...fields });
const UpdateSchema = z.object({
  reviewId: z.string().min(3).max(64),
  rating: fields.rating.optional(),
  title: fields.title.optional(),
  comment: fields.comment.optional(),
});

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const product = new URL(request.url).searchParams.get('productId');
    if (!product) throw new ValidationError('productId is required.');
    const auth = await getAuthContext(request);
    return apiSuccess(
      await listProductReviews({ product, ...parsePaging(request, 10, 50), viewerId: auth?.customer.id })
    );
  } catch (error) {
    return handleApiError(request, error, 'GET /api/reviews');
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const auth = await requireAuth(request);
    await enforceRateLimit(request, 'reviews_write', 10, 60, auth.customer.id);
    const input = await parseBody(request, CreateSchema);
    return apiSuccess(await createReview(auth.customer, input), { status: 201 });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/reviews');
  }
}

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const auth = await requireAuth(request);
    await enforceRateLimit(request, 'reviews_write', 10, 60, auth.customer.id);
    const input = await parseBody(request, UpdateSchema);
    return apiSuccess(await updateOwnReview(auth.customer.id, input));
  } catch (error) {
    return handleApiError(request, error, 'PATCH /api/reviews');
  }
}
