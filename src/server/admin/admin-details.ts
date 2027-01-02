/**
 * Read models for the admin detail screens and the public-form inboxes.
 * Unknown ids raise 404; password hashes and tokens are never selected.
 */
import type { DbRow } from '@/server/db/client';
import type { CurrencyCode } from '@/lib/i18n/types';
import type pg from 'pg';
import { getDbPool } from '@/server/db/client';
import { createMoney } from '@/domains/catalog/utils/money';
import { NotFoundError } from '@/server/security/http';

const iso = (value: unknown): string | null => (value ? new Date(value as string).toISOString() : null);
const money = (minor: unknown, currency: unknown = 'USD') =>
  createMoney(Number(minor || 0), (currency || 'USD') as CurrencyCode);
const lastFour = (value: string | null): string | null => (value ? `****${value.slice(-4)}` : null);

async function history(db: pg.Pool, targetType: string, targetId: string) {
  const res = await db.query(
    `SELECT action, actor_name, actor_role, outcome, metadata, timestamp FROM audit_logs
     WHERE target_type = $1 AND target_id = $2 ORDER BY timestamp DESC LIMIT 50;`,
    [targetType, targetId]
  );
  return res.rows.map((r) => ({
    action: r.action,
    actorName: r.actor_name,
    actorRole: r.actor_role,
    outcome: r.outcome,
    metadata: r.metadata,
    at: iso(r.timestamp),
  }));
}

export async function getAdminProductDetail(id: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const res = await db.query(
    `SELECT p.*, b.name AS brand_name, c.name_en AS category_name
     FROM products p
     LEFT JOIN brands b ON b.id = p.brand_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = $1;`,
    [id]
  );
  const p = res.rows[0];
  if (!p) throw new NotFoundError('Product not found.');

  const [offers, sales] = await Promise.all([
    db.query(
      `SELECT o.*, s.name AS seller_name, s.status AS seller_status FROM seller_offers o
       JOIN sellers s ON s.id = o.seller_id WHERE o.product_id = $1 ORDER BY o.price_minor;`,
      [id]
    ),
    db.query(
      `SELECT COALESCE(SUM(oi.quantity), 0)::int AS units, COALESCE(SUM(oi.line_total_minor), 0) AS revenue
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE oi.product_id = $1 AND o.status NOT IN ('cancelled', 'pending_payment');`,
      [id]
    ),
  ]);

  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    title: { en: p.title_en, bn: p.title_bn, ar: p.title_ar, hi: p.title_hi },
    description: { en: p.description_en, bn: p.description_bn, ar: p.description_ar, hi: p.description_hi },
    brand: { id: p.brand_id, name: p.brand_name },
    category: { id: p.category_id, name: p.category_name },
    specifications: p.specifications,
    tags: p.tags,
    images: [p.primary_image_url, ...(p.gallery_images || [])].filter(Boolean),
    isActive: Boolean(p.is_active),
    moderationStatus: p.moderation_status,
    moderationReason: p.moderation_reason,
    isSpecVerified: Boolean(p.is_spec_verified),
    sourceProvenance: p.source_provenance,
    rating: { average: Number(p.rating_avg), count: Number(p.rating_count) },
    offers: offers.rows.map((o) => ({
      offerId: o.id,
      sellerId: o.seller_id,
      sellerName: o.seller_name,
      sellerStatus: o.seller_status,
      sku: o.sku,
      condition: o.condition,
      price: money(o.price_minor, o.currency),
      stockQuantity: Number(o.stock_quantity),
      reservedQuantity: Number(o.reserved_quantity || 0),
      inventoryState: o.inventory_state,
    })),
    sales: { unitsSold: sales.rows[0].units, revenue: money(sales.rows[0].revenue) },
    history: await history(db, 'product', id),
    createdAt: iso(p.created_at),
    updatedAt: iso(p.updated_at),
  };
}

export async function getAdminSellerDetail(id: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const res = await db.query('SELECT * FROM sellers WHERE id = $1;', [id]);
  const s = res.rows[0];
  if (!s) throw new NotFoundError('Seller not found.');

  const [members, applications, offers, totals] = await Promise.all([
    db.query(
      `SELECT c.id, c.email, c.first_name, c.last_name, m.membership_role, m.status
       FROM seller_memberships m JOIN customers c ON c.id = m.customer_id WHERE m.seller_id = $1;`,
      [id]
    ),
    db.query('SELECT * FROM seller_applications WHERE seller_id = $1 ORDER BY submitted_at DESC;', [id]),
    db.query(
      `SELECT o.id, o.product_id, o.sku, o.price_minor, o.currency, o.stock_quantity, o.inventory_state,
              p.title_en, p.moderation_status
       FROM seller_offers o JOIN products p ON p.id = o.product_id
       WHERE o.seller_id = $1 ORDER BY o.created_at DESC LIMIT 100;`,
      [id]
    ),
    db.query(
      `SELECT (SELECT COUNT(*)::int FROM seller_offers WHERE seller_id = $1) AS offers,
              COUNT(*)::int AS packages,
              COALESCE(SUM(sp.grand_total_minor), 0) AS gmv
       FROM seller_packages sp JOIN orders o ON o.id = sp.order_id
       WHERE sp.seller_id = $1 AND sp.status <> 'cancelled' AND o.status <> 'pending_payment';`,
      [id]
    ),
  ]);

  return {
    id: s.id,
    name: s.name,
    slug: s.slug,
    email: s.email,
    tier: s.tier,
    status: s.status,
    isVerified: Boolean(s.is_verified),
    tagline: s.tagline,
    description: s.description,
    business: {
      legalName: s.business_legal_name,
      taxId: lastFour(s.tax_id),
      registrationNumber: s.registration_number,
      country: s.country,
      contactPhone: s.contact_phone,
      payoutAccount: lastFour(s.payout_account_id),
    },
    rating: { average: Number(s.rating_avg), count: Number(s.rating_count) },
    members: members.rows.map((m) => ({
      customerId: m.id,
      email: m.email,
      name: `${m.first_name} ${m.last_name}`,
      role: m.membership_role,
      status: m.status,
    })),
    applications: applications.rows.map((a) => ({
      id: a.id,
      storeName: a.store_name,
      storeDescription: a.store_description,
      status: a.status,
      reviewerNotes: a.reviewer_notes,
      submittedAt: iso(a.submitted_at),
      decidedAt: iso(a.decided_at),
    })),
    offers: offers.rows.map((o) => ({
      offerId: o.id,
      productId: o.product_id,
      productTitle: o.title_en,
      productModerationStatus: o.moderation_status,
      sku: o.sku,
      price: money(o.price_minor, o.currency),
      stockQuantity: Number(o.stock_quantity),
      inventoryState: o.inventory_state,
    })),
    totals: { offers: totals.rows[0].offers, packages: totals.rows[0].packages, gmv: money(totals.rows[0].gmv) },
    history: await history(db, 'seller', id),
    createdAt: iso(s.created_at),
    updatedAt: iso(s.updated_at),
  };
}

export async function getAdminOrderDetail(id: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const res = await db.query(
    `SELECT o.*, c.email AS customer_email, c.first_name, c.last_name
     FROM orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = $1;`,
    [id]
  );
  const o = res.rows[0];
  if (!o) throw new NotFoundError('Order not found.');

  const [packages, items, payments, refunds, returns, timeline, notes] = await Promise.all([
    db.query(
      `SELECT sp.*, s.name AS seller_name FROM seller_packages sp LEFT JOIN sellers s ON s.id = sp.seller_id
       WHERE sp.order_id = $1 ORDER BY sp.created_at;`,
      [id]
    ),
    db.query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY created_at, id;', [id]),
    db.query('SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC;', [id]),
    db.query('SELECT * FROM refund_requests WHERE order_id = $1 ORDER BY created_at DESC;', [id]),
    db.query('SELECT * FROM return_requests WHERE order_id = $1 ORDER BY created_at DESC;', [id]),
    db.query('SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at DESC;', [id]),
    db.query('SELECT * FROM order_timeline_notes WHERE order_id = $1 ORDER BY created_at DESC;', [id]),
  ]);

  const amount = (minor: unknown) => money(minor, o.currency);
  return {
    orderId: o.id,
    status: o.status,
    paymentStatus: o.payment_status,
    fulfillmentStatus: o.fulfillment_status,
    paymentMethod: o.payment_method,
    deliveryMethod: o.delivery_method,
    customer: {
      id: o.customer_id,
      email: o.customer_email || o.contact_email || '',
      name: o.first_name ? `${o.first_name} ${o.last_name}` : '',
    },
    contactEmail: o.contact_email,
    shippingAddress: o.shipping_address,
    itemsSubtotal: amount(o.items_subtotal_minor),
    discountTotal: amount(o.discount_total_minor),
    couponCode: o.coupon_code,
    shippingTotal: amount(o.shipping_total_minor),
    taxTotal: amount(o.tax_total_minor),
    grandTotal: amount(o.grand_total_minor),
    packages: packages.rows.map((p) => ({
      packageId: p.id,
      packageNumber: p.package_number,
      sellerId: p.seller_id,
      sellerName: p.seller_name,
      status: p.status,
      carrier: p.carrier,
      trackingNumber: p.tracking_number,
      subtotal: amount(p.subtotal_minor),
      shipping: amount(p.shipping_minor),
      dispatchedAt: iso(p.dispatched_at),
      deliveredAt: iso(p.delivered_at),
    })),
    items: items.rows.map((i) => ({
      orderItemId: i.id,
      packageId: i.package_id,
      productId: i.product_id,
      sellerId: i.seller_id,
      sku: i.sku,
      title: i.title,
      quantity: Number(i.quantity),
      unitPrice: amount(i.unit_price_minor),
      lineTotal: amount(i.line_total_minor),
      fulfillmentStatus: i.fulfillment_status,
    })),
    payments: payments.rows.map((p) => ({
      paymentId: p.id,
      provider: p.provider,
      reference: p.provider_reference,
      status: p.status,
      testMode: Boolean(p.test_mode),
      amount: money(p.amount_minor, p.currency),
      createdAt: iso(p.created_at),
    })),
    refunds: refunds.rows.map((r) => ({
      refundId: r.id,
      status: r.status,
      gatewayStatus: r.payment_gateway_status,
      reason: r.reason,
      amount: money(r.amount_minor, r.currency),
      createdAt: iso(r.created_at),
    })),
    returns: returns.rows.map((r) => ({
      returnId: r.id,
      status: r.status,
      reason: r.reason,
      itemsSummary: r.items_summary,
      estimatedRefund: money(r.refund_amount_minor, r.currency),
      createdAt: iso(r.created_at),
    })),
    timeline: timeline.rows.map((h) => ({
      scope: h.scope,
      packageId: h.package_id,
      previousStatus: h.previous_status,
      newStatus: h.new_status,
      actorRole: h.actor_role,
      reason: h.reason,
      at: iso(h.created_at),
    })),
    notes: notes.rows.map((n) => ({ id: n.id, authorName: n.actor_name, note: n.note, at: iso(n.created_at) })),
    createdAt: iso(o.created_at),
    updatedAt: iso(o.updated_at),
  };
}

export async function getAdminCustomerDetail(id: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const res = await db.query(
    `SELECT id, email, first_name, last_name, phone, status, role, admin_role, email_verified,
            created_at, last_login_at
     FROM customers WHERE id = $1;`,
    [id]
  );
  const c = res.rows[0];
  if (!c) throw new NotFoundError('Customer not found.');

  const [totals, orders, addresses, returns, refunds] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::int AS orders,
              COALESCE(SUM(grand_total_minor) FILTER (WHERE status NOT IN ('cancelled', 'pending_payment')), 0) AS spent
       FROM orders WHERE customer_id = $1;`,
      [id]
    ),
    db.query(
      `SELECT id, status, payment_status, item_count, grand_total_minor, currency, created_at
       FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50;`,
      [id]
    ),
    db.query('SELECT * FROM customer_addresses WHERE customer_id = $1 ORDER BY created_at DESC;', [id]),
    db.query('SELECT * FROM return_requests WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50;', [id]),
    db.query('SELECT * FROM refund_requests WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50;', [id]),
  ]);

  return {
    id: c.id,
    email: c.email,
    name: `${c.first_name} ${c.last_name}`,
    phone: c.phone,
    status: c.status,
    role: c.role,
    adminRole: c.admin_role,
    emailVerified: Boolean(c.email_verified),
    createdAt: iso(c.created_at),
    lastLoginAt: iso(c.last_login_at),
    ordersCount: totals.rows[0].orders,
    totalSpent: money(totals.rows[0].spent),
    orders: orders.rows.map((o) => ({
      orderId: o.id,
      status: o.status,
      paymentStatus: o.payment_status,
      itemCount: Number(o.item_count),
      grandTotal: money(o.grand_total_minor, o.currency),
      createdAt: iso(o.created_at),
    })),
    addresses: addresses.rows.map((a) => ({
      id: a.id,
      label: a.label,
      fullName: a.full_name,
      streetAddress: a.street_line1,
      streetAddress2: a.street_line2,
      city: a.city,
      stateOrProvince: a.state_province,
      postalCode: a.postal_code,
      countryCode: a.country_code,
      phoneNumber: a.phone,
    })),
    returns: returns.rows.map((r) => ({
      returnId: r.id,
      orderId: r.order_id,
      status: r.status,
      estimatedRefund: money(r.refund_amount_minor, r.currency),
      createdAt: iso(r.created_at),
    })),
    refunds: refunds.rows.map((r) => ({
      refundId: r.id,
      orderId: r.order_id,
      status: r.status,
      amount: money(r.amount_minor, r.currency),
      createdAt: iso(r.created_at),
    })),
    history: await history(db, 'customer', id),
  };
}

const INBOXES = {
  contact: {
    table: 'contact_messages',
    columns: 'id, name, email, subject, message, order_id AS "orderId", status, created_at AS "createdAt"',
  },
  affiliate: {
    table: 'affiliate_applications',
    columns: 'id, name, email, website, audience, status, created_at AS "createdAt"',
  },
  newsletter: {
    table: 'newsletter_subscribers',
    columns: 'id, email, locale, status, created_at AS "createdAt"',
  },
} as const;

/** Newest first. `table` and `columns` come only from the constant above. */
export async function listSubmissions(
  kind: keyof typeof INBOXES,
  page: number,
  limit: number,
  pool?: pg.Pool
): Promise<{ rows: Record<string, unknown>[]; total: number }> {
  const db = pool || getDbPool();
  const { table, columns } = INBOXES[kind];
  const [rows, count] = await Promise.all([
    db.query(`SELECT ${columns} FROM ${table} ORDER BY created_at DESC, id LIMIT $1 OFFSET $2;`, [
      limit,
      (page - 1) * limit,
    ]),
    db.query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM ${table};`),
  ]);
  return { rows: rows.rows, total: count.rows[0]!.total };
}
