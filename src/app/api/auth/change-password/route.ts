import { PasswordChangeSchema } from '@/domains/customer/schemas/auth.schema';
import { attachAuthCookies, requireAuth } from '@/server/auth/auth-middleware';
import { changePassword } from '@/server/auth/session-service';
import { extractClientIp } from '@/server/security/rate-limiter';
import { apiSuccess, handleApiError, readJsonBody, ValidationError } from '@/server/security/http';
import type { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const auth = await requireAuth(request);
    const parsed = PasswordChangeSchema.safeParse(await readJsonBody(request, 4096));
    if (!parsed.success) {
      throw new ValidationError('Invalid password change payload', parsed.error.flatten().fieldErrors);
    }

    const session = await changePassword(
      {
        customerId: auth.customer.id,
        sessionId: auth.sessionId,
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      },
      { userAgent: request.headers.get('user-agent'), ipAddress: extractClientIp(request) }
    );

    const response = apiSuccess({
      changed: true,
      token: session.sessionToken,
      csrfToken: session.csrfToken,
      expiresIn: session.expiresIn,
      expiresAt: session.expiresAt,
    });
    attachAuthCookies(response, session.sessionToken, session.csrfToken, session.expiresIn, request);
    return response;
  } catch (error) {
    return handleApiError(request, error, 'POST /api/auth/change-password');
  }
}
