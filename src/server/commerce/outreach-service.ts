import crypto from 'node:crypto';
import type pg from 'pg';
import { getDbPool } from '@/server/db/client';

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 12)}`;

export async function saveContactMessage(
  input: { name: string; email: string; subject: string; message: string; orderId?: string },
  pool?: pg.Pool
): Promise<{ reference: string }> {
  const reference = newId('msg');
  await (pool || getDbPool()).query(
    `INSERT INTO contact_messages (id, name, email, subject, message, order_id) VALUES ($1, $2, $3, $4, $5, $6);`,
    [reference, input.name, input.email.toLowerCase(), input.subject, input.message, input.orderId || null]
  );
  return { reference };
}

/** Silent on repeats, so the response does not reveal who is subscribed. */
export async function subscribeNewsletter(email: string, locale: string, pool?: pg.Pool): Promise<void> {
  await (pool || getDbPool()).query(
    `INSERT INTO newsletter_subscribers (id, email, locale) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET status = 'subscribed', locale = EXCLUDED.locale;`,
    [newId('sub'), email.toLowerCase(), locale]
  );
}

/** One application per email; repeats are ignored for the same reason. */
export async function saveAffiliateApplication(
  input: { name: string; email: string; website?: string; audience: string },
  pool?: pg.Pool
): Promise<void> {
  await (pool || getDbPool()).query(
    `INSERT INTO affiliate_applications (id, name, email, website, audience) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO NOTHING;`,
    [newId('aff'), input.name, input.email.toLowerCase(), input.website || null, input.audience]
  );
}
