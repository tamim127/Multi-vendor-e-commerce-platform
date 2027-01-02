import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { saveContactMessage } from '@/server/commerce/outreach-service';
import { enforceRateLimit, parseBody, requireJsonContentType } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const ContactSchema = z.object({
  name: z.string().trim().min(2).max(128),
  email: z.string().trim().email().max(255),
  subject: z.string().trim().min(3).max(255),
  message: z.string().trim().min(10).max(5000),
  orderId: z.string().trim().max(64).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await enforceRateLimit(request, 'contact', 5, 600);
    requireJsonContentType(request);
    const input = await parseBody(request, ContactSchema);
    return apiSuccess(await saveContactMessage(input), { status: 201 });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/contact');
  }
}
