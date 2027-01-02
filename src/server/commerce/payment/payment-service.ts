import crypto from 'node:crypto';
import type pg from 'pg';
import { getDbPool } from '@/server/db/client';
import { AppError, ConflictError, NotFoundError } from '@/server/security/http';
import { transitionOrderLifecycle } from '../order-lifecycle';
import { sweepStaleReservations } from '../reservation-sweeper';
import { getPaymentProvider, type ChargeRequest } from './provider';

async function recordPayment(
  db: pg.Pool | pg.PoolClient,
  row: { orderId: string; provider: string; reference: string; amountMinor: number; currency: string; status: string; testMode: boolean }
): Promise<void> {
  await db.query(
    `INSERT INTO payments (id, order_id, provider, provider_reference, amount_minor, currency, status, test_mode)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
    [
      `pay-${crypto.randomUUID().slice(0, 12)}`,
      row.orderId,
      row.provider,
      row.reference,
      row.amountMinor,
      row.currency,
      row.status,
      row.testMode,
    ]
  );
}

export async function payOrder(
  customerId: string,
  orderId: string,
  testOutcome?: ChargeRequest['testOutcome'],
  pool?: pg.Pool
): Promise<{ orderId: string; status: string; paymentStatus: 'paid'; testMode: boolean; reference: string }> {
  const targetPool = pool || getDbPool();
  const provider = getPaymentProvider();
  if (!provider) {
    throw new AppError('Online payment is not available yet.', 503, 'PAYMENT_NOT_CONFIGURED');
  }

  await sweepStaleReservations(targetPool);
  const res = await targetPool.query<{ status: string; grand_total_minor: number; currency: string }>(
    'SELECT status, grand_total_minor, currency FROM orders WHERE id = $1 AND customer_id = $2;',
    [orderId, customerId]
  );
  const order = res.rows[0];
  if (!order) throw new NotFoundError('Order not found.');
  if (order.status !== 'pending_payment') throw new ConflictError('This order is not awaiting payment.');

  const amountMinor = Number(order.grand_total_minor);
  const result = await provider.charge({ orderId, amountMinor, currency: order.currency, testOutcome });
  const record = {
    orderId,
    provider: provider.name,
    reference: result.reference,
    amountMinor,
    currency: order.currency,
    testMode: provider.testMode,
  };

  if (result.status !== 'succeeded') {
    await recordPayment(targetPool, { ...record, status: 'declined' });
    throw new AppError(result.failureReason || 'The payment was declined.', 402, 'PAYMENT_DECLINED');
  }

  // The order row lock inside the transition lets only one of two parallel payments through
  await transitionOrderLifecycle(
    {
      orderId,
      targetStatus: 'confirmed',
      actorId: customerId,
      actorRole: 'customer',
      reason: provider.testMode ? 'TEST MODE payment (no money moved)' : 'Payment captured',
    },
    targetPool,
    (client) => recordPayment(client, { ...record, status: 'succeeded' })
  );

  return { orderId, status: 'confirmed', paymentStatus: 'paid', testMode: provider.testMode, reference: result.reference };
}
