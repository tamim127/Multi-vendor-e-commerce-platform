/**
 * Runs before every API request and the sign-in pages (Next.js 16 proxy, Node.js runtime).
 *  - shared per-IP rate limits for the whole API
 *  - blocks cross-site browser writes
 *  - strips unsafe "?redirect=" targets before the sign-in pages load
 */
import { NextResponse, type NextRequest } from 'next/server';
import { isSafeRedirectPath } from '@/lib/http/safe-redirect';
import { enforceRateLimit } from '@/server/security/rate-limiter';
import { ForbiddenError, handleApiError } from '@/server/security/http';

const PROBES = new Set(['/api/health', '/api/ready']);
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, searchParams } = request.nextUrl;

  if (!pathname.startsWith('/api/')) {
    const target = searchParams.get('redirect');
    if (target === null || isSafeRedirectPath(target)) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.searchParams.delete('redirect');
    return NextResponse.redirect(url);
  }

  if (PROBES.has(pathname)) return NextResponse.next();

  try {
    const isWrite = !SAFE_METHODS.has(request.method);
    // Browsers label the origin relationship; non-browser clients send no such header.
    if (
      isWrite &&
      request.headers.get('sec-fetch-site') === 'cross-site' &&
      !request.headers.has('authorization')
    ) {
      throw new ForbiddenError('Cross-site requests are not allowed.');
    }

    const perMinute = Number(process.env['API_RATE_LIMIT_PER_MINUTE']) || 600;
    await enforceRateLimit(request, { name: 'api', maxRequests: perMinute, windowSeconds: 60 });
    if (isWrite) {
      await enforceRateLimit(request, {
        name: 'api_write',
        maxRequests: Math.ceil(perMinute / 5),
        windowSeconds: 60,
      });
      if (pathname.startsWith('/api/checkout/')) {
        await enforceRateLimit(request, { name: 'api_checkout', maxRequests: 30, windowSeconds: 60 });
      }
    }
    return NextResponse.next();
  } catch (error) {
    return handleApiError(request, error, 'proxy');
  }
}

export const config: { matcher: string[] } = {
  matcher: ['/api/:path*', '/login', '/register', '/account/login'],
};
