import crypto from 'node:crypto';
import type pg from 'pg';
import { NextResponse } from 'next/server';
import { getDbPool } from '@/server/db/client';
import { appLogger } from '@/lib/observability/logger';
import { RateLimitError } from './errors';

/**
 * Two layers of rate limiting:
 *  - consumeRateLimit / enforceRateLimit: PostgreSQL-backed, shared by all instances. Use these.
 *  - checkRateLimit: synchronous, per-process only. Kept for callers that cannot await.
 * If PostgreSQL is unreachable the shared limiter degrades to the per-process store.
 */

/** Returned by extractClientIp when no trustworthy client address exists. */
export const UNKNOWN_CLIENT_IP = 'direct-untrusted-client';

// Without a trusted proxy every visitor shares one bucket, so it only acts as a flood ceiling.
const UNKNOWN_CLIENT_MULTIPLIER = 20;

export interface RateLimitConfig {
  maxRequests: number;
  windowSeconds: number;
  prefix?: string;
}

export interface RateLimitResult {
  isAllowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
  clientIp: string;
}

const memoryStore = new Map<string, { count: number; resetAt: number }>();

setInterval(() => {
  const now = Date.now();
  for (const [key, record] of memoryStore.entries()) {
    if (record.resetAt <= now) memoryStore.delete(key);
  }
}, 60000).unref?.();

// Tests share one database, so each test process gets its own key namespace.
let namespace = process.env['NODE_ENV'] === 'test' ? crypto.randomUUID() : '';

const digest = (value: string): string =>
  crypto.createHash('sha256').update(value).digest('hex').slice(0, 32);

/** Builds a bucket key. Subjects (emails, IPs) are hashed so they are not stored in clear. */
export function bucketKey(name: string, ...subjects: string[]): string {
  return [name, ...subjects.map((s) => digest(namespace + s))].join(':');
}

let warnedUntrusted = false;

/**
 * Client IP, trusted only when TRUSTED_PROXY=true.
 * Next.js fills x-forwarded-for from the socket only when the header is absent, so a direct
 * client can spoof it; without a proxy there is no address we can believe.
 */
export function extractClientIp(request: Request): string {
  if (process.env['TRUSTED_PROXY'] !== 'true') {
    if (process.env['NODE_ENV'] === 'production' && !warnedUntrusted) {
      warnedUntrusted = true;
      appLogger.warn('TRUSTED_PROXY is not "true": per-IP rate limiting is disabled');
    }
    return UNKNOWN_CLIENT_IP;
  }

  // A single-value header set by the edge, e.g. cf-connecting-ip. Only honoured when configured.
  const edgeHeader = process.env['CLIENT_IP_HEADER'];
  if (edgeHeader) {
    const value = request.headers.get(edgeHeader)?.trim();
    if (value) return value.slice(0, 64);
  }

  // Each trusted proxy appends one entry, so count TRUSTED_PROXY_HOPS from the right.
  const parts = (request.headers.get('x-forwarded-for') || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 0) {
    const hops = Math.max(1, Number(process.env['TRUSTED_PROXY_HOPS']) || 1);
    return parts[Math.max(0, parts.length - hops)]!.slice(0, 64);
  }

  return request.headers.get('x-real-ip')?.trim().slice(0, 64) || UNKNOWN_CLIENT_IP;
}

function ipLimit(clientIp: string, maxRequests: number): number {
  return clientIp === UNKNOWN_CLIENT_IP ? maxRequests * UNKNOWN_CLIENT_MULTIPLIER : maxRequests;
}

function toResult(
  count: number,
  limit: number,
  resetSeconds: number,
  clientIp: string
): RateLimitResult {
  return {
    isAllowed: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    resetSeconds: Math.max(1, resetSeconds),
    clientIp,
  };
}

function consumeMemory(key: string, windowSeconds: number): { count: number; resetSeconds: number } {
  const now = Date.now();
  let record = memoryStore.get(key);
  if (!record || record.resetAt <= now) {
    record = { count: 0, resetAt: now + windowSeconds * 1000 };
    memoryStore.set(key, record);
  }
  record.count += 1;
  return { count: record.count, resetSeconds: Math.ceil((record.resetAt - now) / 1000) };
}

/** Atomically counts one hit against a shared bucket. */
export async function consumeRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number,
  pool?: pg.Pool
): Promise<RateLimitResult> {
  try {
    const target = pool || getDbPool();
    const res = await target.query<{ hits: number; reset_seconds: number }>(
      `INSERT INTO rate_limit_buckets AS b (key, hits, reset_at)
       VALUES ($1, 1, NOW() + make_interval(secs => $2))
       ON CONFLICT (key) DO UPDATE SET
         hits = CASE WHEN b.reset_at <= NOW() THEN 1 ELSE b.hits + 1 END,
         reset_at = CASE WHEN b.reset_at <= NOW() THEN EXCLUDED.reset_at ELSE b.reset_at END
       RETURNING hits, CEIL(EXTRACT(EPOCH FROM (reset_at - NOW())))::int AS reset_seconds;`,
      [key, windowSeconds]
    );

    // Opportunistic cleanup so the table does not grow without bound.
    if (Math.random() < 0.005) {
      void target
        .query('DELETE FROM rate_limit_buckets WHERE reset_at <= NOW();')
        .catch(() => {});
    }

    const row = res.rows[0]!;
    return toResult(row.hits, maxRequests, row.reset_seconds, '');
  } catch (err) {
    appLogger.warn('Shared rate limiter unavailable; using per-process fallback', {}, err);
    const local = consumeMemory(key, windowSeconds);
    return toResult(local.count, maxRequests, local.resetSeconds, '');
  }
}

/** Returns one hit to a bucket, e.g. after a successful login. */
export async function refundRateLimit(key: string, pool?: pg.Pool): Promise<void> {
  const local = memoryStore.get(key);
  if (local) local.count = Math.max(0, local.count - 1);
  await (pool || getDbPool())
    .query('UPDATE rate_limit_buckets SET hits = GREATEST(hits - 1, 0) WHERE key = $1;', [key])
    .catch(() => {});
}

/** Deletes the bucket `key` and every bucket nested under it (`key:...`). */
export async function clearRateLimit(key: string, pool?: pg.Pool): Promise<void> {
  for (const k of memoryStore.keys()) {
    if (k === key || k.startsWith(`${key}:`)) memoryStore.delete(k);
  }
  // Keys are "name:hex:hex"; escape LIKE wildcards that may appear in the name.
  const like = `${key.replace(/[\\%_]/g, '\\$&')}:%`;
  await (pool || getDbPool())
    .query('DELETE FROM rate_limit_buckets WHERE key = $1 OR key LIKE $2;', [key, like])
    .catch(() => {});
}

export interface EnforceRateLimitOptions {
  name: string;
  maxRequests: number;
  windowSeconds: number;
  /** Limit by this identity (user id, email) instead of the client IP. */
  subject?: string;
}

/** Shared limit for route handlers; throws RateLimitError (429) when exceeded. */
export async function enforceRateLimit(
  request: Request,
  options: EnforceRateLimitOptions
): Promise<RateLimitResult> {
  const clientIp = extractClientIp(request);
  const limit = options.subject ? options.maxRequests : ipLimit(clientIp, options.maxRequests);
  const result = await consumeRateLimit(
    bucketKey(options.name, options.subject ?? clientIp),
    limit,
    options.windowSeconds
  );
  if (!result.isAllowed) throw new RateLimitError(result.resetSeconds);
  return { ...result, clientIp };
}

/** Per-process limit. Prefer enforceRateLimit: this one is not shared between instances. */
export function checkRateLimit(
  request: Request,
  config: RateLimitConfig = { maxRequests: 100, windowSeconds: 60, prefix: 'global' }
): RateLimitResult {
  const clientIp = extractClientIp(request);
  const local = consumeMemory(`${config.prefix || 'api'}:${clientIp}`, config.windowSeconds);
  return toResult(local.count, ipLimit(clientIp, config.maxRequests), local.resetSeconds, clientIp);
}

/** Clears rate limit buckets (test isolation). */
export function resetRateLimitsForTests(): void {
  memoryStore.clear();
  namespace = crypto.randomUUID();
}

/** Wraps a route handler with the shared per-IP limit. */
export function withRateLimit<C>(
  config: RateLimitConfig,
  handler: (request: Request, context: C) => Promise<NextResponse>
): (request: Request, context: C) => Promise<NextResponse> {
  return async (request, context) => {
    const clientIp = extractClientIp(request);
    const rate = await consumeRateLimit(
      bucketKey(config.prefix || 'api', clientIp),
      ipLimit(clientIp, config.maxRequests),
      config.windowSeconds
    );
    if (!rate.isAllowed) {
      return NextResponse.json(
        { success: false, error: 'Too Many Requests', code: 'RATE_LIMITED', retryAfter: rate.resetSeconds },
        { status: 429, headers: { 'Retry-After': String(rate.resetSeconds) } }
      );
    }
    const response = await handler(request, context);
    response.headers.set('X-RateLimit-Limit', String(rate.limit));
    response.headers.set('X-RateLimit-Remaining', String(rate.remaining));
    response.headers.set('X-RateLimit-Reset', String(rate.resetSeconds));
    return response;
  };
}
