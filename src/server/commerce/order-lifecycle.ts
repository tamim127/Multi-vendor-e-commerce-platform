import type { DbRow } from '@/server/db/client';
import crypto from 'node:crypto';
import type pg from 'pg';
import { getDbPool, withTransaction } from '@/server/db/client';
import {
  confirmOrderReservationsInTx,
  releaseOrderReservationsInTx,
} from './inventory-service';
import { createRefundRequestInTx, paidShareMinor, releaseCouponInTx, restockItemsInTx } from './order-effects';
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/security/http';

export type OrderLifecycleStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'processing'
  | 'partially_shipped'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'partially_refunded'
  | 'refunded';

export type PackageLifecycleStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderLifecycleStatus, OrderLifecycleStatus[]> = {
  pending_payment: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['partially_shipped', 'shipped', 'cancelled'],
  partially_shipped: ['shipped', 'delivered', 'partially_refunded'],
  shipped: ['delivered', 'partially_refunded', 'refunded'],
  delivered: ['partially_refunded', 'refunded'],
  cancelled: [],
  partially_refunded: ['refunded'],
  refunded: [],
};

export const ALLOWED_PACKAGE_TRANSITIONS: Record<PackageLifecycleStatus, PackageLifecycleStatus[]> = {
  pending: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

/**
 * Transitions an order status with explicit validation, inventory lifecycle hooks, and audit history.
 */
export async function transitionOrderLifecycle(
  params: {
    orderId: string;
    targetStatus: OrderLifecycleStatus;
    actorId: string;
    actorRole: string;
    reason?: string;
  },
  pool?: pg.Pool,
  /** Extra writes that must commit together with the transition (e.g. the payment record). */
  inTx?: (client: pg.PoolClient) => Promise<void>
): Promise<{ previousStatus: string; newStatus: OrderLifecycleStatus }> {
  const targetPool = pool || getDbPool();

  return await withTransaction(
    async (client) => {
      const orderRes = await client.query<{ status: string; payment_status: string }>(
        'SELECT status, payment_status FROM orders WHERE id = $1 FOR UPDATE;',
        [params.orderId]
      );

      if (orderRes.rows.length === 0) {
        throw new NotFoundError(`Order ${params.orderId} not found.`);
      }

      const currentStatus = (orderRes.rows[0]!.status || 'pending_payment') as OrderLifecycleStatus;
      const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];

      if (!allowed.includes(params.targetStatus)) {
        throw new ConflictError(
          `Invalid order status transition from "${currentStatus}" to "${params.targetStatus}".`
        );
      }

      let nextPaymentStatus = orderRes.rows[0]!.payment_status;
      if (params.targetStatus === 'confirmed') {
        const confirmed = await confirmOrderReservationsInTx(client, params.orderId, params.actorId);
        if (confirmed === 0) {
          throw new ConflictError('The stock held for this order is no longer reserved. Please order again.');
        }
        nextPaymentStatus = 'paid';
      } else if (params.targetStatus === 'cancelled') {
        const shipped = await client.query(
          `SELECT 1 FROM seller_packages WHERE order_id = $1 AND status IN ('shipped', 'delivered') LIMIT 1;`,
          [params.orderId]
        );
        if (shipped.rows.length > 0) {
          throw new ConflictError('Parts of this order have shipped, so it cannot be cancelled. Request a return instead.');
        }

        await releaseOrderReservationsInTx(
          client,
          params.orderId,
          params.actorId,
          params.reason || 'Order cancelled',
          'released'
        );

        if (currentStatus === 'pending_payment') {
          nextPaymentStatus = 'failed';
        } else {
          // Stock was already deducted and the buyer has paid
          await restockItemsInTx(client, params.orderId, params.actorId);
          await createRefundRequestInTx(client, params.orderId, params.reason || 'Order cancelled');
          nextPaymentStatus = 'refund_pending';
        }

        await client.query(
          `UPDATE seller_packages SET status = 'cancelled', fulfillment_status = 'cancelled', updated_at = NOW()
           WHERE order_id = $1;`,
          [params.orderId]
        );
        await client.query(`UPDATE order_items SET fulfillment_status = 'cancelled' WHERE order_id = $1;`, [
          params.orderId,
        ]);
        await client.query(`UPDATE orders SET fulfillment_status = 'cancelled' WHERE id = $1;`, [params.orderId]);
        await releaseCouponInTx(client, params.orderId);
      } else if (params.targetStatus === 'refunded' || params.targetStatus === 'partially_refunded') {
        nextPaymentStatus = params.targetStatus;
      } else if (['processing', 'shipped', 'delivered'].includes(params.targetStatus)) {
        // Keep packages and items in step with an order-level override
        const from =
          params.targetStatus === 'processing'
            ? ['pending']
            : params.targetStatus === 'shipped'
              ? ['pending', 'processing']
              : ['pending', 'processing', 'shipped'];
        await client.query(
          `UPDATE seller_packages
           SET status = $2::text, fulfillment_status = $2::text,
               dispatched_at = CASE WHEN $2::text <> 'processing' THEN COALESCE(dispatched_at, NOW()) ELSE dispatched_at END,
               delivered_at = CASE WHEN $2::text = 'delivered' THEN NOW() ELSE delivered_at END,
               updated_at = NOW()
           WHERE order_id = $1 AND status = ANY($3);`,
          [params.orderId, params.targetStatus, from]
        );
        await client.query(
          `UPDATE order_items SET fulfillment_status = $2
           WHERE order_id = $1 AND fulfillment_status = ANY($3);`,
          [params.orderId, params.targetStatus, from]
        );
        if (params.targetStatus !== 'processing') {
          await client.query(`UPDATE orders SET fulfillment_status = 'fulfilled' WHERE id = $1;`, [params.orderId]);
        }
      }

      await inTx?.(client);

      await client.query(
        `UPDATE orders
         SET status = $2, payment_status = $3, updated_at = NOW()
         WHERE id = $1;`,
        [params.orderId, params.targetStatus, nextPaymentStatus]
      );

      await client.query(
        `INSERT INTO order_status_history (
           id, order_id, scope, previous_status, new_status, actor_id, actor_role, reason
         ) VALUES ($1, $2, 'order', $3, $4, $5, $6, $7);`,
        [
          `osh-${crypto.randomUUID().slice(0, 12)}`,
          params.orderId,
          currentStatus,
          params.targetStatus,
          params.actorId,
          params.actorRole,
          params.reason || null,
        ]
      );

      await client.query(
        `INSERT INTO audit_logs (
           id, actor_id, actor_name, actor_role, action, target_type, target_id, metadata, outcome
         ) VALUES ($1, $2, $3, $4, 'ORDER_LIFECYCLE_TRANSITION', 'order', $5, $6, 'success');`,
        [
          `aud-${crypto.randomUUID().slice(0, 12)}`,
          params.actorId,
          params.actorId,
          params.actorRole,
          params.orderId,
          JSON.stringify({ previousStatus: currentStatus, newStatus: params.targetStatus, reason: params.reason }),
        ]
      );

      return { previousStatus: currentStatus, newStatus: params.targetStatus };
    },
    undefined,
    targetPool
  );
}

/**
 * Transitions a seller fulfillment package status, enforcing seller ownership & valid state transitions,
 * and recalculating parent order fulfillment state automatically.
 */
export async function transitionSellerPackageLifecycle(
  params: {
    packageId: string;
    sellerId: string;
    targetStatus: PackageLifecycleStatus;
    carrier?: string;
    trackingNumber?: string;
    actorId: string;
  },
  pool?: pg.Pool
): Promise<DbRow> {
  const targetPool = pool || getDbPool();

  return await withTransaction(
    async (client) => {
      // Lock the parent order first (same lock order as reservation expiry)
      const orderRes = await client.query<{
        status: string;
        payment_status: string;
        items_subtotal_minor: number;
        discount_total_minor: number;
        tax_total_minor: number;
        grand_total_minor: number;
      }>(
        `SELECT status, payment_status, items_subtotal_minor, discount_total_minor, tax_total_minor, grand_total_minor
         FROM orders
         WHERE id = (SELECT order_id FROM seller_packages WHERE id = $1)
         FOR UPDATE;`,
        [params.packageId]
      );

      const pkgRes = await client.query<DbRow>(
        'SELECT * FROM seller_packages WHERE id = $1 FOR UPDATE;',
        [params.packageId]
      );

      if (pkgRes.rows.length === 0) {
        throw new NotFoundError(`Seller package ${params.packageId} not found.`);
      }

      const pkg = pkgRes.rows[0];
      if (pkg.seller_id !== params.sellerId) {
        throw new ForbiddenError('Cannot update fulfillment package belonging to another seller.');
      }

      const order = orderRes.rows[0];
      if (
        !order ||
        !['paid', 'partially_refunded'].includes(order.payment_status) ||
        order.status === 'cancelled' ||
        order.status === 'refunded'
      ) {
        throw new ConflictError('This order is not paid, so its packages cannot be fulfilled.');
      }

      const currentStatus = (pkg.status || 'pending') as PackageLifecycleStatus;
      const allowed = ALLOWED_PACKAGE_TRANSITIONS[currentStatus] || [];

      if (!allowed.includes(params.targetStatus)) {
        throw new ConflictError(
          `Invalid package fulfillment transition from "${currentStatus}" to "${params.targetStatus}".`
        );
      }

      const nextCarrier = params.carrier ?? pkg.carrier;
      const nextTracking = params.trackingNumber ?? pkg.tracking_number;

      const updatedPkgRes = await client.query(
        `UPDATE seller_packages
         SET status = $2::text,
             fulfillment_status = $2::text,
             carrier = $3,
             tracking_number = $4,
             dispatched_at = CASE WHEN $2::text = 'shipped' THEN COALESCE(dispatched_at, NOW()) ELSE dispatched_at END,
             delivered_at = CASE WHEN $2::text = 'delivered' THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END,
             updated_at = NOW()
         WHERE id = $1
         RETURNING *;`,
        [params.packageId, params.targetStatus, nextCarrier, nextTracking]
      );

      if (params.targetStatus === 'cancelled') {
        // Before the items are marked cancelled, so they are still counted
        await restockItemsInTx(client, pkg.order_id, params.actorId, params.packageId);
        await createRefundRequestInTx(
          client,
          pkg.order_id,
          `Seller cancelled package ${pkg.package_number}`,
          paidShareMinor(order, Number(pkg.subtotal_minor)) + Number(pkg.shipping_minor)
        );
      }

      // Update order_items linked to this package
      await client.query(
        `UPDATE order_items
         SET fulfillment_status = $2, carrier = $3, tracking_number = $4
         WHERE order_id = $1 AND package_id = $5;`,
        [pkg.order_id, params.targetStatus, nextCarrier, nextTracking, params.packageId]
      );

      // Derive parent order aggregate fulfillment status from the packages still being fulfilled
      const siblingPkgs = await client.query<{ status: string }>(
        'SELECT status FROM seller_packages WHERE order_id = $1;',
        [pkg.order_id]
      );

      const statuses = siblingPkgs.rows.map((r) => r.status).filter((s) => s !== 'cancelled');
      let derivedOrderStatus: string | null = null;
      let derivedFulfillment = 'unfulfilled';

      if (statuses.length === 0) {
        derivedOrderStatus = 'cancelled';
        derivedFulfillment = 'cancelled';
        await client.query(`UPDATE orders SET payment_status = 'refund_pending' WHERE id = $1;`, [pkg.order_id]);
        await releaseCouponInTx(client, pkg.order_id);
      } else if (statuses.every((s) => s === 'delivered')) {
        derivedOrderStatus = 'delivered';
        derivedFulfillment = 'fulfilled';
      } else if (statuses.every((s) => s === 'shipped' || s === 'delivered')) {
        derivedOrderStatus = 'shipped';
        derivedFulfillment = 'fulfilled';
      } else if (statuses.some((s) => s === 'shipped' || s === 'delivered')) {
        derivedOrderStatus = 'partially_shipped';
        derivedFulfillment = 'partially_fulfilled';
      } else if (statuses.some((s) => s === 'processing')) {
        derivedOrderStatus = 'processing';
      }

      if (derivedOrderStatus) {
        await client.query(
          `UPDATE orders
           SET status = CASE WHEN status IN ('cancelled', 'refunded', 'partially_refunded') THEN status ELSE $2 END,
               fulfillment_status = $3,
               carrier = COALESCE($4, carrier),
               tracking_number = COALESCE($5, tracking_number),
               updated_at = NOW()
           WHERE id = $1;`,
          [pkg.order_id, derivedOrderStatus, derivedFulfillment, nextCarrier, nextTracking]
        );
      }

      await client.query(
        `INSERT INTO order_status_history (
           id, order_id, package_id, scope, previous_status, new_status, actor_id, actor_role, reason
         ) VALUES ($1, $2, $3, 'package', $4, $5, $6, 'seller', $7);`,
        [
          `osh-${crypto.randomUUID().slice(0, 12)}`,
          pkg.order_id,
          params.packageId,
          currentStatus,
          params.targetStatus,
          params.actorId,
          nextTracking ? `Updated tracking: ${nextTracking}` : null,
        ]
      );

      return updatedPkgRes.rows[0];
    },
    undefined,
    targetPool
  );
}
