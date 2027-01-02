import type { NextResponse } from 'next/server';
import { getBrandBySlug } from '@/server/catalog/storefront-service';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }): Promise<NextResponse> {
  try {
    const { slug } = await context.params;
    return apiSuccess(await getBrandBySlug(slug));
  } catch (error) {
    return handleApiError(request, error, 'GET /api/catalog/brands/[slug]');
  }
}
