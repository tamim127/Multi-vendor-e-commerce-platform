/**
 * Accepts only same-origin relative paths for "?redirect=" style parameters.
 * Rejects absolute URLs, protocol-relative "//host", backslash tricks and control characters.
 */
export function isSafeRedirectPath(value: string): boolean {
  return (
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    // Rejecting control characters is the point of this check.
    // eslint-disable-next-line no-control-regex
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

export function safeRedirectPath(value: string | null | undefined, fallback = '/account'): string {
  return value && isSafeRedirectPath(value) ? value : fallback;
}
