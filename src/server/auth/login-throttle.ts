/**
 * Brute-force protection that an attacker cannot use to lock a victim out.
 *  - per (email, client IP): 5 failures per 15 minutes
 *  - per email across all IPs: 100 failures per hour, waived for an IP that has signed in
 *    to the account before
 * Attempts are counted atomically before the password is checked, so parallel guesses
 * cannot slip past the limit. Unknown emails are counted the same way (no enumeration).
 */
import type pg from 'pg';
import {
  UNKNOWN_CLIENT_IP,
  bucketKey,
  clearRateLimit,
  consumeRateLimit,
  refundRateLimit,
} from '@/server/security/rate-limiter';
import { RateLimitError } from '@/server/security/errors';

export const PAIR_MAX_FAILURES = 5;
const PAIR_WINDOW_SECONDS = 15 * 60;
export const ACCOUNT_MAX_FAILURES = 100;
const ACCOUNT_WINDOW_SECONDS = 60 * 60;
// Without TRUSTED_PROXY there is no client IP, so only the account bucket exists.
export const NO_IP_MAX_FAILURES = 30;

const MESSAGE = 'Too many failed sign-in attempts. Wait a while or reset your password.';

export async function reserveLoginAttempt(
  email: string,
  ip: string | undefined,
  customerId: string | undefined,
  pool: pg.Pool
): Promise<{ succeeded: () => Promise<void> }> {
  const hasIp = Boolean(ip) && ip !== UNKNOWN_CLIENT_IP;
  const pairKey = hasIp ? bucketKey('login_pair', email, ip!) : null;
  const accountKey = bucketKey('login_account', email);

  if (pairKey) {
    const pair = await consumeRateLimit(pairKey, PAIR_MAX_FAILURES, PAIR_WINDOW_SECONDS, pool);
    if (!pair.isAllowed) throw new RateLimitError(pair.resetSeconds, MESSAGE);
  }

  const account = await consumeRateLimit(
    accountKey,
    hasIp ? ACCOUNT_MAX_FAILURES : NO_IP_MAX_FAILURES,
    hasIp ? ACCOUNT_WINDOW_SECONDS : PAIR_WINDOW_SECONDS,
    pool
  );
  if (!account.isAllowed) {
    const knownDevice =
      hasIp &&
      Boolean(customerId) &&
      (
        await pool.query('SELECT 1 FROM user_sessions WHERE customer_id = $1 AND ip_address = $2 LIMIT 1;', [
          customerId,
          ip,
        ])
      ).rows.length > 0;
    if (!knownDevice) throw new RateLimitError(account.resetSeconds, MESSAGE);
  }

  return {
    succeeded: async () => {
      if (pairKey) await clearRateLimit(pairKey, pool);
      await refundRateLimit(accountKey, pool);
    },
  };
}

/** Lifts every sign-in block for an email, used after a password reset. */
export async function clearLoginThrottle(email: string, pool?: pg.Pool): Promise<void> {
  await clearRateLimit(bucketKey('login_account', email), pool);
  await clearRateLimit(bucketKey('login_pair', email), pool);
}
