import type { DbRow } from '@/server/db/client';
import type pg from 'pg';
import { getDbPool } from '@/server/db/client';
import { NotFoundError } from '@/server/security/http';

/**
 * Guest order tracking. A wrong id and a wrong email give the same answer, and
 * the response carries no names, street address, prices or internal notes.
 */
export async function trackOrder(orderId: string, email: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const res = await db.query(
    `SELECT o.* FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     WHERE o.id = $1 AND (LOWER(o.contact_email) = $2 OR LOWER(c.email) = $2);`,
    [orderId.trim(), email.trim().toLowerCase()]
  );
  const o = res.rows[0];
  if (!o) throw new NotFoundError('No order matches that order number and email.');

  const [packages, items, history] = await Promise.all([
    db.query('SELECT * FROM seller_packages WHERE order_id = $1 ORDER BY package_number;', [o.id]),
    db.query('SELECT package_id, title, quantity FROM order_items WHERE order_id = $1;', [o.id]),
    db.query(
      'SELECT scope, new_status, created_at FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC;',
      [o.id]
    ),
  ]);

  return {
    orderId: o.id,
    status: o.status,
    paymentStatus: o.payment_status,
    fulfillmentStatus: o.fulfillment_status,
    createdAt: new Date(o.created_at).toISOString(),
    estimatedDelivery: o.estimated_delivery || null,
    destination: { city: o.shipping_address?.city || '', country: o.shipping_address?.country || '' },
    packages: packages.rows.map((p) => ({
      packageNumber: p.package_number,
      status: p.status,
      carrier: p.carrier || null,
      trackingNumber: p.tracking_number || null,
      dispatchedAt: p.dispatched_at ? new Date(p.dispatched_at).toISOString() : null,
      deliveredAt: p.delivered_at ? new Date(p.delivered_at).toISOString() : null,
      items: items.rows
        .filter((i) => i.package_id === p.id)
        .map((i) => ({ title: i.title, quantity: Number(i.quantity) })),
    })),
    timeline: history.rows.map((h) => ({
      scope: h.scope,
      status: h.new_status,
      at: new Date(h.created_at).toISOString(),
    })),
  };
}
