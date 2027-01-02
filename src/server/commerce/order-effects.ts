import crypto from 'node:crypto';
import type pg from 'pg';

/** Side effects shared by every path that cancels an order or a package. Call inside a transaction. */

export async function releaseCouponInTx(client: pg.PoolClient, orderId: string): Promise<void> {
  const released = await client.query<{ coupon_id: string }>(
    `UPDATE coupon_redemptions SET status = 'released'
     WHERE order_id = $1 AND status = 'applied'
     RETURNING coupon_id;`,
    [orderId]
  );
  for (const row of released.rows) {
    await client.query(
      'UPDATE coupons SET current_usage_count = GREATEST(0, current_usage_count - 1) WHERE id = $1;',
      [row.coupon_id]
    );
  }
}

/** Puts already-deducted stock of the given order items back on sale. */
export async function restockItemsInTx(
  client: pg.PoolClient,
  orderId: string,
  actorId: string,
  packageId?: string
): Promise<void> {
  const items = await client.query<{ offer_id: string; quantity: number }>(
    `SELECT offer_id, SUM(quantity)::int AS quantity FROM order_items
     WHERE order_id = $1 AND offer_id IS NOT NULL AND fulfillment_status IS DISTINCT FROM 'cancelled'
       AND ($2::text IS NULL OR package_id = $2)
     GROUP BY offer_id ORDER BY offer_id;`,
    [orderId, packageId ?? null]
  );

  for (const item of items.rows) {
    await addStockInTx(client, item, orderId, actorId, 'Cancelled before delivery');
  }
}

/** Puts the units of a completed (received) return back on sale. Call once per return. */
export async function restockReturnInTx(
  client: pg.PoolClient,
  returnId: string,
  orderId: string,
  actorId: string
): Promise<void> {
  const items = await client.query<{ offer_id: string; quantity: number }>(
    `SELECT oi.offer_id, SUM(ri.quantity)::int AS quantity
     FROM return_request_items ri JOIN order_items oi ON oi.id = ri.order_item_id
     WHERE ri.return_id = $1 AND oi.offer_id IS NOT NULL
     GROUP BY oi.offer_id ORDER BY oi.offer_id;`,
    [returnId]
  );
  for (const item of items.rows) {
    await addStockInTx(client, item, orderId, actorId, `Return ${returnId} received`);
  }
}

async function addStockInTx(
  client: pg.PoolClient,
  item: { offer_id: string; quantity: number },
  orderId: string,
  actorId: string,
  reason: string
): Promise<void> {
  const updated = await client.query<{ stock_quantity: number; reserved_quantity: number }>(
    `UPDATE seller_offers
     SET stock_quantity = stock_quantity + $2,
         inventory_state = CASE
           WHEN stock_quantity + $2 - reserved_quantity <= 0 THEN 'out_of_stock'
           WHEN stock_quantity + $2 - reserved_quantity <= 5 THEN 'low_stock'
           ELSE 'in_stock' END,
         updated_at = NOW()
     WHERE id = $1
     RETURNING stock_quantity, reserved_quantity;`,
    [item.offer_id, item.quantity]
  );
  const row = updated.rows[0];
  if (!row) return;
  await client.query(
    `INSERT INTO inventory_movements (
       id, offer_id, order_id, actor_id, movement_type, quantity_delta,
       stock_before, stock_after, reserved_before, reserved_after, reason
     ) VALUES ($1, $2, $3, $4, 'RESTOCK', $5, $6, $7, $8, $8, $9);`,
    [
      `mov-${crypto.randomUUID().slice(0, 12)}`,
      item.offer_id,
      orderId,
      actorId,
      item.quantity,
      Number(row.stock_quantity) - item.quantity,
      row.stock_quantity,
      row.reserved_quantity,
      reason,
    ]
  );
}

export interface OrderMoney {
  items_subtotal_minor: number;
  discount_total_minor: number;
  tax_total_minor: number;
  grand_total_minor: number;
}

/** What the buyer actually paid for `goodsMinor` of list-price goods (discount and tax shared pro rata). */
export function paidShareMinor(order: OrderMoney, goodsMinor: number): number {
  const subtotal = Number(order.items_subtotal_minor);
  if (subtotal <= 0) return 0;
  const discount = Number(order.discount_total_minor || 0);
  const discountShare = Math.round((discount * goodsMinor) / subtotal);
  const net = goodsMinor - discountShare;
  const taxable = subtotal - discount;
  const taxShare = taxable > 0 ? Math.round((Number(order.tax_total_minor) * net) / taxable) : 0;
  return net + taxShare;
}

/**
 * Records money owed back to the buyer. No money moves here: the request waits
 * for an admin and a configured payment gateway.
 */
export async function createRefundRequestInTx(
  client: pg.PoolClient,
  orderId: string,
  reason: string,
  amountMinor?: number
): Promise<string | null> {
  const res = await client.query<{
    customer_id: string;
    currency: string;
    grand_total_minor: number;
    refunded: string;
  }>(
    `SELECT o.customer_id, o.currency, o.grand_total_minor,
            COALESCE((SELECT SUM(amount_minor) FROM refund_requests r
                      WHERE r.order_id = o.id AND r.status <> 'rejected'), 0) AS refunded
     FROM orders o WHERE o.id = $1;`,
    [orderId]
  );
  const order = res.rows[0];
  if (!order) return null;
  const remaining = Number(order.grand_total_minor) - Number(order.refunded);
  const amount = Math.min(remaining, amountMinor ?? remaining);
  if (amount <= 0) return null;

  const id = `rfd-${crypto.randomUUID().slice(0, 12)}`;
  await client.query(
    `INSERT INTO refund_requests (id, order_id, customer_id, amount_minor, currency, reason)
     VALUES ($1, $2, $3, $4, $5, $6);`,
    [id, orderId, order.customer_id, amount, order.currency, reason]
  );
  return id;
}
