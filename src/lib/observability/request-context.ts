/**
 * ==============================================================================
 * OBSERVABILITY — REQUEST CONTEXT & CORRELATION IDS
 * ==============================================================================
 * Correlation ID generation and extraction for distributed request tracking.
 */

export function extractOrGenerateCorrelationId(headers?: Headers): string {
  const existing = (
    headers?.get('x-correlation-id') ||
    headers?.get('x-request-id') ||
    headers?.get('traceparent')
  )?.trim();
  // Client-supplied ids end up in logs and response headers, so accept only a safe shape.
  if (existing && /^[\w:.-]{1,128}$/.test(existing)) {
    return existing;
  }
  return `req-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}
