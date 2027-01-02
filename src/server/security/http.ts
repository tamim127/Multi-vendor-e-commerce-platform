import { NextResponse } from 'next/server';
import { applySecurityHeaders } from './headers';
import { extractOrGenerateCorrelationId } from '@/lib/observability/request-context';
import { appLogger } from '@/lib/observability/logger';
import { sanitizeDbError } from '@/server/db/client';

import {
  AppError,
  PayloadTooLargeError,
  RateLimitError,
  ValidationError,
} from './errors';

export * from './errors';

async function readTextBounded(request: Request, maxBytes: number): Promise<string> {
  if (Number(request.headers.get('content-length')) > maxBytes) {
    throw new PayloadTooLargeError(maxBytes);
  }
  if (!request.body) return '';

  // Count while streaming: a chunked request has no content-length to check up front.
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new PayloadTooLargeError(maxBytes);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Reads and parses JSON body with strict maximum payload byte restriction.
 * The cap also bounds the Zod 3 array-error memory advisory (GHSA-mrhx-c7xc-m3w5).
 */
export async function readJsonBody<T = Record<string, unknown>>(
  request: Request,
  maxBytes = 262_144
): Promise<T> {
  const rawText = await readTextBounded(request, maxBytes);

  if (!rawText.trim()) {
    return {} as T;
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw new ValidationError('Malformed JSON request body.');
  }
}

/**
 * Creates a standardized JSON success response with correlation ID and security headers.
 */
export function apiSuccess<T>(
  data: T,
  options?: { status?: number; meta?: Record<string, unknown>; correlationId?: string; cacheControl?: string }
): NextResponse {
  const body: Record<string, unknown> = {
    success: true,
    data,
  };
  if (options?.meta) {
    body['meta'] = options.meta;
  }

  const response = NextResponse.json(body, { status: options?.status ?? 200 });
  if (options?.correlationId) {
    response.headers.set('x-correlation-id', options.correlationId);
  }
  response.headers.set('Cache-Control', options?.cacheControl ?? 'no-store');
  return applySecurityHeaders(response);
}

/** Maps constraint and input SQLSTATEs (raw or wrapped by dbQuery) to client errors. */
function clientDbError(error: unknown): AppError | null {
  if (!(error instanceof Error)) return null;
  const code =
    (error as { code?: string }).code ?? /^Database error \[(\w{5})\]/.exec(error.message)?.[1];
  switch (code) {
    case '23505':
      return new AppError('A record with these details already exists.', 409, 'CONFLICT');
    case '23503':
      return new AppError('A referenced record does not exist.', 400, 'VALIDATION_ERROR');
    case '23514':
    case '22001':
    case '22003':
    case '22P02':
      return new AppError('The request contains an invalid value.', 400, 'VALIDATION_ERROR');
    default:
      return null;
  }
}

/**
 * Serializes any thrown error into a safe, redacted API error contract.
 */
export function handleApiError(request: Request, error: unknown, contextName: string): NextResponse {
  const correlationId = extractOrGenerateCorrelationId(request.headers);

  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      appLogger.error(`${contextName} failure`, { correlationId, code: error.code }, error);
    } else {
      appLogger.warn(`${contextName} rejected request`, { correlationId, code: error.code, status: error.statusCode });
    }

    const res = NextResponse.json(
      {
        success: false,
        error: error.message,
        code: error.code,
        details: error.details,
        correlationId,
      },
      { status: error.statusCode }
    );
    res.headers.set('x-correlation-id', correlationId);
    res.headers.set('Cache-Control', 'no-store');
    if (error instanceof RateLimitError) {
      res.headers.set('Retry-After', String(error.retryAfterSeconds));
    }
    return applySecurityHeaders(res);
  }

  const dbError = clientDbError(error);
  if (dbError) {
    return handleApiError(request, dbError, contextName);
  }

  // Map raw DB / connection errors safely without leaking passwords or stack internals
  const sanitized = sanitizeDbError(error);
  const msgLower = error instanceof Error ? error.message.toLowerCase() : '';
  const isConnError =
    msgLower.includes('econnrefused') ||
    msgLower.includes('timeout') ||
    msgLower.includes('connection') ||
    msgLower.includes('eacces') ||
    msgLower.includes('database error');

  const statusCode = isConnError ? 503 : 500;
  const code = isConnError ? 'DATABASE_UNAVAILABLE' : 'INTERNAL_SERVER_ERROR';

  appLogger.error(`Unhandled error in ${contextName}`, { correlationId, code }, error);

  const res = NextResponse.json(
    {
      success: false,
      error: isConnError
        ? 'Required backend database service is currently unavailable.'
        : 'An unexpected internal server error occurred.',
      code,
      correlationId,
      ...(process.env.NODE_ENV !== 'production' && sanitized.code ? { pgCode: sanitized.code } : {}),
    },
    { status: statusCode }
  );
  res.headers.set('x-correlation-id', correlationId);
  res.headers.set('Cache-Control', 'no-store');
  return applySecurityHeaders(res);
}
