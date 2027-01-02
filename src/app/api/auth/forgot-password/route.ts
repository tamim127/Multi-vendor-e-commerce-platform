import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { requestPasswordReset } from '@/server/auth/session-service';
import { enforceRateLimit } from '@/server/security/rate-limiter';
import { apiSuccess, handleApiError, readJsonBody, ValidationError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

const ForgotSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await enforceRateLimit(request, { name: 'auth_forgot', maxRequests: 5, windowSeconds: 60 });
    const body = await readJsonBody(request, 8192);
    const parsed = ForgotSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Valid email address is required.');
    }

    const result = await requestPasswordReset(parsed.data.email);
    // Identical response whether or not the account exists
    return apiSuccess({
      accepted: result.accepted,
      ...(result.resetTokenPreview ? { resetTokenPreview: result.resetTokenPreview } : {}),
      message: 'If an account matches that email, password reset instructions have been processed.',
    });
  } catch (error) {
    return handleApiError(request, error, 'POST /api/auth/forgot-password');
  }
}
