import { NextResponse } from 'next/server';
import { appLogger } from '@/lib/observability/logger';
import { RegisterSchema } from '@/domains/customer/schemas/auth.schema';
import { GUEST_CART_COOKIE_NAME, registerCustomer } from '@/server/auth/session-service';
import { attachAuthCookies, getCookieValue } from '@/server/auth/auth-middleware';
import { mergeGuestCartIntoCustomerCart } from '@/server/commerce/cart-service';
import { enforceRateLimit, extractClientIp } from '@/server/security/rate-limiter';
import { applySecurityHeaders } from '@/server/security/headers';
import { handleApiError, readJsonBody, ValidationError } from '@/server/security/http';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    await enforceRateLimit(request, { name: 'auth_register', maxRequests: 10, windowSeconds: 60 });
    const body = await readJsonBody(request, 65536);
    const parsed = RegisterSchema.safeParse(body);

    if (!parsed.success) {
      throw new ValidationError('Registration validation failed', parsed.error.flatten().fieldErrors);
    }

    const result = await registerCustomer(parsed.data, {
      userAgent: request.headers.get('user-agent'),
      ipAddress: extractClientIp(request),
    });

    // Merge the guest cart; a failure here must not fail a session that already exists
    const guestCartToken = getCookieValue(request, GUEST_CART_COOKIE_NAME);
    if (guestCartToken) {
      await mergeGuestCartIntoCustomerCart(guestCartToken, result.customer.id).catch((err) =>
        appLogger.error('Guest cart merge failed', { userId: result.customer.id }, err)
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        data: {
          customer: result.customer,
          token: result.sessionToken,
          csrfToken: result.csrfToken,
          expiresIn: result.expiresIn,
          expiresAt: result.expiresAt,
          emailDelivery: result.emailDelivery,
          ...(result.verificationTokenPreview ? { verificationTokenPreview: result.verificationTokenPreview } : {}),
          message: 'Account created successfully.',
        },
      },
      { status: 201 }
    );

    attachAuthCookies(response, result.sessionToken, result.csrfToken, result.expiresIn, request);
    response.headers.set('Cache-Control', 'no-store');
    return applySecurityHeaders(response);
  } catch (error) {
    return handleApiError(request, error, 'POST /api/auth/register');
  }
}
