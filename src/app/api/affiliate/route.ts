import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { saveAffiliateApplication } from '@/server/commerce/outreach-service';
import { enforceRateLimit, parseBody, requireJsonContentType } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const AffiliateSchema = z.object({
  name: z.string().trim().min(2).max(128),
  email: z.string().trim().email().max(255),
  website: z
    .string()
    .trim()
    .url()
    .max(500)
    .refine((u) => /^https?:\/\//i.test(u), 'Must be an http(s) address')
    .optional(),
  audience: z.string().trim().min(10).max(2000),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await enforceRateLimit(request, 'affiliate', 5, 600);
    requireJsonContentType(request);
    const input = await parseBody(request, AffiliateSchema);
    await saveAffiliateApplication(input);
    return apiSuccess({ received: true }, { status: 201 });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/affiliate');
  }
}
