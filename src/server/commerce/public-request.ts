import type { z } from 'zod';
import { enforceRateLimit as enforceSharedRateLimit } from '@/server/security/rate-limiter';
import { readJsonBody, ValidationError } from '@/server/security/http';

/** Shared (database-backed) limit, per client IP or, when given, per subject such as a customer id. */
export async function enforceRateLimit(
  request: Request,
  name: string,
  maxRequests: number,
  windowSeconds = 60,
  subject?: string
): Promise<void> {
  await enforceSharedRateLimit(request, { name, maxRequests, windowSeconds, subject });
}

/** Anonymous forms have no CSRF token; requiring JSON stops plain cross-site form posts. */
export function requireJsonContentType(request: Request): void {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    throw new ValidationError('Content-Type must be application/json.');
  }
}

export function parsePaging(request: Request, defaultLimit = 24, maxLimit = 100): { page: number; limit: number } {
  const params = new URL(request.url).searchParams;
  const page = Math.trunc(Number(params.get('page'))) || 1;
  const limit = Math.trunc(Number(params.get('limit'))) || defaultLimit;
  return { page: Math.min(10_000, Math.max(1, page)), limit: Math.min(maxLimit, Math.max(1, limit)) };
}

export async function parseBody<S extends z.ZodTypeAny>(
  request: Request,
  schema: S,
  maxBytes = 16_384
): Promise<z.output<S>> {
  const parsed = schema.safeParse(await readJsonBody(request, maxBytes));
  if (!parsed.success) {
    throw new ValidationError('Invalid request payload', parsed.error.flatten().fieldErrors);
  }
  return parsed.data;
}
