import type { NextResponse } from 'next/server';

/**
 * Standard enterprise HTTP security headers according to OWASP Top 10 guidelines.
 */
export const SECURITY_HEADERS: Record<string, string> = {
  // Prevent MIME type sniffing
  'X-Content-Type-Options': 'nosniff',
  // Deny clickjacking
  'X-Frame-Options': 'DENY',
  // The legacy XSS auditor is itself exploitable; disable it and rely on the CSP
  'X-XSS-Protection': '0',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  // No CORS headers: the API is same-origin only.
};

/**
 * Applies OWASP security headers to any NextResponse.
 */
export function applySecurityHeaders(response: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!response.headers.has(key)) {
      response.headers.set(key, value);
    }
  }
  return response;
}

