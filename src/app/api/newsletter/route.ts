import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { subscribeNewsletter } from '@/server/commerce/outreach-service';
import { enforceRateLimit, parseBody, requireJsonContentType } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const NewsletterSchema = z.object({
  email: z.string().trim().email().max(255),
  locale: z.enum(['en', 'bn', 'ar', 'hi']).default('en'),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await enforceRateLimit(request, 'newsletter', 5, 600);
    requireJsonContentType(request);
    const { email, locale } = await parseBody(request, NewsletterSchema);
    await subscribeNewsletter(email, locale);
    return apiSuccess({ subscribed: true });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/newsletter');
  }
}
