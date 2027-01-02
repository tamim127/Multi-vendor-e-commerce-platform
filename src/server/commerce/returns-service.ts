import type { DbRow } from '@/server/db/client';
import crypto from 'node:crypto';
import type pg from 'pg';
import { getDbPool, withTransaction } from '@/server/db/client';
import { createMoney } from '@/domains/catalog/utils/money';
import { NotFoundError, ValidationError } from '@/server/security/http';
import { paidShareMinor } from './order-effects';

export const RETURN_WINDOW_DAYS = 30;

const ELIGIBLE_SQL = `
  SELECT oi.id, oi.title, oi.quantity, oi.unit_price_minor, oi.currency,
         (sp.status = 'delivered') AS delivered,
         (sp.delivered_at >= NOW() - make_interval(days => ${RETURN_WINDOW_DAYS})) AS in_window,
         COALESCE((SELECT SUM(ri.quantity) FROM return_request_items ri
                   JOIN return_requests r ON r.id = ri.return_id
                   WHERE ri.order_item_id = oi.id AND r.status <> 'rejected'), 0)::int AS already_requested
  FROM order_items oi
  JOIN seller_packages sp ON sp.id = oi.package_id
  WHERE oi.order_id = $1`;

async function ownedOrder(db: pg.Pool | pg.PoolClient, customerId: string, orderId: string, lock = false) {
  const res = await db.query(
    `SELECT * FROM orders WHERE id = $1 AND customer_id = $2 ${lock ? 'FOR UPDATE' : ''};`,
    [orderId, customerId]
  );
  if (!res.rows[0]) throw new NotFoundError('Order not found.');
  return res.rows[0];
}

const returnableQuantity = (row: DbRow): number =>
  row.delivered && row.in_window ? Math.max(0, Number(row.quantity) - Number(row.already_requested)) : 0;

export async function getReturnEligibility(customerId: string, orderId: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  await ownedOrder(db, customerId, orderId);
  const res = await db.query(`${ELIGIBLE_SQL};`, [orderId]);
  return {
    orderId,
    returnWindowDays: RETURN_WINDOW_DAYS,
    items: res.rows.map((r) => ({
      orderItemId: r.id,
      title: r.title,
      quantity: Number(r.quantity),
      returnableQuantity: returnableQuantity(r),
      ineligibleReason: !r.delivered
        ? 'not_delivered'
        : !r.in_window
          ? 'window_closed'
          : returnableQuantity(r) === 0
            ? 'already_requested'
            : null,
    })),
  };
}

export async function createReturnRequest(
  customerId: string,
  input: { orderId: string; reason: string; items: Array<{ orderItemId: string; quantity: number }> },
  pool?: pg.Pool
): Promise<Record<string, DbRow>> {
  return withTransaction(
    async (client) => {
      // The order lock stops two requests claiming the same units
      const order = await ownedOrder(client, customerId, input.orderId, true);
      const res = await client.query(`${ELIGIBLE_SQL};`, [order.id]);
      const byId = new Map(res.rows.map((r) => [r.id, r]));

      if (new Set(input.items.map((i) => i.orderItemId)).size !== input.items.length) {
        throw new ValidationError('Each order item may appear only once.');
      }

      let goodsMinor = 0;
      const summary: string[] = [];
      for (const item of input.items) {
        const row = byId.get(item.orderItemId);
        if (!row) throw new ValidationError('That item is not part of this order.');
        if (item.quantity > returnableQuantity(row)) {
          throw new ValidationError(`"${row.title}" cannot be returned in that quantity.`);
        }
        goodsMinor += Number(row.unit_price_minor) * item.quantity;
        summary.push(`${item.quantity} x ${row.title}`);
      }

      const id = `ret-${crypto.randomUUID().slice(0, 12)}`;
      const refundAmount = paidShareMinor(order, goodsMinor);
      await client.query(
        `INSERT INTO return_requests (id, order_id, customer_id, reason, items_summary, refund_amount_minor, currency)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        [id, order.id, customerId, input.reason.trim(), summary.join('; '), refundAmount, order.currency]
      );
      for (const item of input.items) {
        await client.query(
          'INSERT INTO return_request_items (return_id, order_item_id, quantity) VALUES ($1, $2, $3);',
          [id, item.orderItemId, item.quantity]
        );
      }

      return {
        returnId: id,
        orderId: order.id,
        status: 'requested',
        estimatedRefund: createMoney(refundAmount, order.currency),
      };
    },
    undefined,
    pool
  );
}

export async function listCustomerReturnsAndRefunds(customerId: string, pool?: pg.Pool): Promise<Record<string, DbRow[]>> {
  const db = pool || getDbPool();
  const [returns, refunds] = await Promise.all([
    db.query('SELECT * FROM return_requests WHERE customer_id = $1 ORDER BY created_at DESC;', [customerId]),
    db.query('SELECT * FROM refund_requests WHERE customer_id = $1 ORDER BY created_at DESC;', [customerId]),
  ]);
  return {
    returns: returns.rows.map((r) => ({
      returnId: r.id,
      orderId: r.order_id,
      reason: r.reason,
      itemsSummary: r.items_summary,
      status: r.status,
      estimatedRefund: createMoney(Number(r.refund_amount_minor), r.currency),
      createdAt: new Date(r.created_at).toISOString(),
    })),
    refunds: refunds.rows.map((r) => ({
      refundId: r.id,
      orderId: r.order_id,
      reason: r.reason,
      status: r.status,
      gatewayStatus: r.payment_gateway_status,
      amount: createMoney(Number(r.amount_minor), r.currency),
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}
