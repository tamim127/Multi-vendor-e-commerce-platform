import type { DbRow } from '@/server/db/client';
import crypto from 'node:crypto';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { closeDbPool, getDbPool } from '@/server/db/client';
import { migrateUp } from '@/server/db/migrator';
import { importCatalog } from '@/server/catalog/importer';
import { queryRealCatalog, listCatalogCategories } from '@/server/catalog/catalog-service';
import { getCategoryBySlug, getDeals, getStore, listStores } from '@/server/catalog/storefront-service';
import { addCartItem, getPersistedCart } from '@/server/commerce/cart-service';
import { placeOrderFromCustomerCart, placeMultiVendorOrder } from '@/server/commerce/order-service';
import { expireStaleReservations } from '@/server/commerce/inventory-service';
import { transitionOrderLifecycle, transitionSellerPackageLifecycle } from '@/server/commerce/order-lifecycle';
import { payOrder } from '@/server/commerce/payment/payment-service';
import { trackOrder } from '@/server/commerce/tracking-service';
import { createReturnRequest, listCustomerReturnsAndRefunds } from '@/server/commerce/returns-service';
import { createReview, listProductReviews } from '@/server/commerce/reviews-service';
import { getSellerDashboard, getSellerPackageDetail } from '@/server/seller/seller-service';
import { resetRateLimitsForTests } from '@/server/security/rate-limiter';
import { POST as contactRoute } from '@/app/api/contact/route';
import { POST as newsletterRoute } from '@/app/api/newsletter/route';
import { TEST_DATABASE_URL } from './test-helper';

describe('Commerce: checkout races, discounts, payment, returns, reviews, storefront', () => {
  const uid = crypto.randomUUID().slice(0, 8);
  const productId = `prod-cf-${uid}`;
  const offerId = `off-cf-${uid}`;
  const sellerId = `sel-cf-${uid}`;
  const categoryId = `cat-cf-child-${uid}`;
  const parentSlug = `cf-parent-${uid}`;
  const couponCode = `SAVE${uid}`.toUpperCase();
  const address = { name: 'A B', street: '1 Main St', city: 'Austin', state: 'TX', postalCode: '78701', country: 'US' };
  const query = <T = DbRow>(sql: string, values: unknown[] = []) =>
    getDbPool()
      .query(sql, values)
      .then((r) => r.rows[0] as T);

  async function customer(tag: string): Promise<string> {
    const id = `cust-${tag}-${uid}`;
    await getDbPool().query(
      `INSERT INTO customers (id, email, password_hash, first_name, last_name) VALUES ($1, $2, 'x', 'Test', 'Buyer');`,
      [id, `${tag}-${uid}@example.com`]
    );
    return id;
  }

  async function checkout(customerId: string, extra: Record<string, unknown> = {}, quantity = 1) {
    await addCartItem({ customerId }, { productId, offerId, quantity });
    return placeOrderFromCustomerCart({
      customerId,
      shippingAddress: address,
      deliveryMethod: 'standard',
      paymentMethod: 'credit_card',
      contactEmail: `contact-${uid}@example.com`,
      ...extra,
    });
  }

  const stock = () =>
    query('SELECT stock_quantity, reserved_quantity FROM seller_offers WHERE id = $1;', [offerId]);

  beforeAll(async () => {
    process.env['DATABASE_URL'] = TEST_DATABASE_URL;
    await closeDbPool();
    resetRateLimitsForTests();
    await migrateUp().catch(() => {});
    const db = getDbPool();

    await db.query(`INSERT INTO categories (id, slug, name_en, level) VALUES ($1, $2, 'Parent', 0);`, [
      `cat-cf-parent-${uid}`,
      parentSlug,
    ]);
    await db.query(`INSERT INTO categories (id, parent_id, slug, name_en, level) VALUES ($1, $2, $3, 'Child', 1);`, [
      categoryId,
      `cat-cf-parent-${uid}`,
      `cf-child-${uid}`,
    ]);

    await importCatalog({
      products: [
        {
          id: productId,
          slug: `cf-item-${uid}`,
          title: { en: `Cfitem ${uid}` },
          description: { en: 'Commerce integration test item.' },
          brand: { id: 'brand-sony', name: 'Sony', slug: 'sony', status: 'featured', isFeatured: true },
          categoryId: 'cat-electronics',
          categoryPath: '/electronics',
          categoryBreadcrumbs: [],
          tags: [],
          status: 'active',
        } as DbRow,
      ],
      offers: [
        {
          id: offerId,
          productId,
          sellerId,
          sellerSku: `SKU-CF-${uid}`,
          price: { amountMinor: 10000, currency: 'USD' },
          compareAtPrice: { amountMinor: 12000, currency: 'USD' },
          inventory: { available: 50, state: 'in_stock' },
          condition: 'new',
          isBuyBoxWinner: true,
        } as DbRow,
      ],
      pool: db,
    });
    await db.query('UPDATE products SET category_id = $2 WHERE id = $1;', [productId, categoryId]);
    await db.query(`UPDATE seller_offers SET compare_at_price_minor = 12000 WHERE id = $1;`, [offerId]);
    await db.query(
      `INSERT INTO coupons (id, code, discount_type, discount_value, usage_limit)
       VALUES ($1, $2, 'percentage', 10, 1);`,
      [`cpn-${uid}`, couponCode]
    );
  });

  afterEach(() => {
    delete process.env['PAYMENT_PROVIDER'];
  });

  afterAll(async () => {
    await getDbPool().query('UPDATE coupons SET is_active = false WHERE id = $1;', [`cpn-${uid}`]);
    await closeDbPool();
  });

  it('creates one order from concurrent checkouts of the same cart', async () => {
    const id = await customer('race');
    await addCartItem({ customerId: id }, { productId, offerId, quantity: 1 });
    const place = () =>
      placeOrderFromCustomerCart({
        customerId: id,
        shippingAddress: address,
        deliveryMethod: 'standard',
        paymentMethod: 'credit_card',
      });
    const outcomes = await Promise.allSettled([place(), place(), place()]);

    expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
    expect((await query('SELECT COUNT(*)::int AS n FROM orders WHERE customer_id = $1;', [id])).n).toBe(1);
  });

  it('returns the same order when an idempotency key is replayed after commit', async () => {
    const id = await customer('idem');
    const first = await checkout(id, { idempotencyKey: `key-${uid}` });
    const again = await placeOrderFromCustomerCart({
      customerId: id,
      shippingAddress: address,
      deliveryMethod: 'standard',
      paymentMethod: 'credit_card',
      idempotencyKey: `key-${uid}`,
    });
    expect(again.orderId).toBe(first.orderId);
  });

  it('gives a customer a new cart after the old one expired', async () => {
    const id = await customer('expired');
    await addCartItem({ customerId: id }, { productId, offerId, quantity: 2 });
    await getDbPool().query(`UPDATE carts SET expires_at = NOW() - INTERVAL '1 day' WHERE customer_id = $1;`, [id]);

    const added = await addCartItem({ customerId: id }, { productId, offerId, quantity: 1 });
    expect(added.cart.itemCount).toBe(1);
    expect((await getPersistedCart({ customerId: id })).cart.itemCount).toBe(1);
  });

  it('applies a coupon once and frees it when the unpaid order expires', async () => {
    const first = await checkout(await customer('coupon1'), { couponCode });
    expect(first.discountTotalMinor).toBe(1000);
    expect(first.grandTotalMinor).toBe(10000 - 1000 + first.shippingTotalMinor + Math.round(9000 * 0.0825));

    const second = await customer('coupon2');
    await expect(checkout(second, { couponCode })).rejects.toThrow('usage limit');
    expect((await getPersistedCart({ customerId: second })).cart.itemCount).toBe(1);

    await getDbPool().query(
      `UPDATE inventory_reservations SET expires_at = NOW() - INTERVAL '1 minute' WHERE order_id = $1;`,
      [first.orderId]
    );
    await expireStaleReservations();
    const used = await query('SELECT current_usage_count FROM coupons WHERE id = $1;', [`cpn-${uid}`]);
    expect(used.current_usage_count).toBe(0);
  });

  it('only takes test payments when enabled and never in production', async () => {
    const id = await customer('pay');
    const order = await checkout(id);
    await expect(payOrder(id, order.orderId)).rejects.toMatchObject({ code: 'PAYMENT_NOT_CONFIGURED' });

    process.env['PAYMENT_PROVIDER'] = 'test';
    const env = process.env as Record<string, string | undefined>;
    const previous = env['NODE_ENV'];
    env['NODE_ENV'] = 'production';
    await expect(payOrder(id, order.orderId)).rejects.toMatchObject({ code: 'PAYMENT_TEST_MODE_FORBIDDEN' });
    env['NODE_ENV'] = previous;

    await expect(payOrder(id, order.orderId, 'decline')).rejects.toMatchObject({ code: 'PAYMENT_DECLINED' });
    await expect(payOrder('someone-else', order.orderId)).rejects.toThrow('not found');

    const outcomes = await Promise.allSettled([payOrder(id, order.orderId), payOrder(id, order.orderId)]);
    expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
    const paid = await query(
      `SELECT COUNT(*)::int AS n FROM payments WHERE order_id = $1 AND status = 'succeeded';`,
      [order.orderId]
    );
    expect(paid.n).toBe(1);
  });

  it('restocks, refunds and stays consistent when a paid order is cancelled', async () => {
    process.env['PAYMENT_PROVIDER'] = 'test';
    const id = await customer('cancel');
    const before = await stock();
    const order = await checkout(id, {}, 2);
    await payOrder(id, order.orderId);
    await transitionOrderLifecycle({ orderId: order.orderId, targetStatus: 'cancelled', actorId: id, actorRole: 'customer' });

    expect(await stock()).toEqual(before);
    const row = await query(
      `SELECT o.payment_status, sp.status AS package_status, r.amount_minor
       FROM orders o JOIN seller_packages sp ON sp.order_id = o.id
       JOIN refund_requests r ON r.order_id = o.id WHERE o.id = $1;`,
      [order.orderId]
    );
    expect(row).toMatchObject({
      payment_status: 'refund_pending',
      package_status: 'cancelled',
      amount_minor: order.grandTotalMinor,
    });
  });

  it('restocks once when the seller cancels a package', async () => {
    process.env['PAYMENT_PROVIDER'] = 'test';
    const id = await customer('pkg');
    const before = await stock();
    const order = await checkout(id);
    await payOrder(id, order.orderId);
    await transitionSellerPackageLifecycle({
      packageId: order.packages[0]!.packageId,
      sellerId,
      targetStatus: 'cancelled',
      actorId: 'seller-user',
    });

    expect(await stock()).toEqual(before);
    const row = await query('SELECT status, payment_status FROM orders WHERE id = $1;', [order.orderId]);
    expect(row).toMatchObject({ status: 'cancelled', payment_status: 'refund_pending' });
  });

  it('tracks, returns and reviews a delivered order without leaking data', async () => {
    process.env['PAYMENT_PROVIDER'] = 'test';
    const id = await customer('after');
    const order = await checkout(id, {}, 2);
    const packageId = order.packages[0]!.packageId;

    const hidden = await getSellerPackageDetail(sellerId, packageId);
    expect(hidden['shippingAddress']).toBeNull();
    await expect(createReview({ id, firstName: 'Test', lastName: 'Buyer' }, {
      productId, rating: 5, title: 'Great', comment: 'Works really well.',
    })).rejects.toThrow('received');

    await payOrder(id, order.orderId);
    for (const targetStatus of ['shipped', 'delivered'] as const) {
      await transitionSellerPackageLifecycle({ packageId, sellerId, targetStatus, actorId: 'seller-user' });
    }

    const tracked = await trackOrder(order.orderId, `CONTACT-${uid}@example.com`);
    expect(tracked['status']).toBe('delivered');
    expect(JSON.stringify(tracked)).not.toContain('Main St');
    await expect(trackOrder(order.orderId, 'wrong@example.com')).rejects.toThrow('No order matches');

    const item = await query('SELECT id FROM order_items WHERE order_id = $1;', [order.orderId]);
    const request = { orderId: order.orderId, reason: 'Changed my mind', items: [{ orderItemId: item.id, quantity: 2 }] };
    await expect(createReturnRequest('someone-else', request)).rejects.toThrow('not found');
    await createReturnRequest(id, request);
    await expect(createReturnRequest(id, request)).rejects.toThrow('cannot be returned');
    expect((await listCustomerReturnsAndRefunds(id))['returns']).toHaveLength(1);

    const author = { id, firstName: 'Test', lastName: 'Buyer' };
    const review = { productId, rating: 4, title: 'Great', comment: 'Works really well.' };
    await createReview(author, review);
    await expect(createReview(author, review)).rejects.toThrow('already');
    expect((await listProductReviews({ product: productId, page: 1, limit: 10 }))['summary']).toMatchObject({
      average: 4,
      count: 1,
    });
    const product = await query('SELECT rating_count FROM products WHERE id = $1;', [productId]);
    expect(product.rating_count).toBe(1);

    const dashboard = await getSellerDashboard(sellerId);
    expect(dashboard['last30Days'].revenue.amountMinor).toBeGreaterThan(0);
  });

  it('refuses to confirm an order whose stock is no longer held', async () => {
    const order = await placeMultiVendorOrder({
      customerId: await customer('nohold'),
      items: [{ offerId, productId, sellerId, quantity: 1 }],
      shippingAddress: address,
      paymentMethod: 'credit_card',
      mode: 'reserve',
    });
    await getDbPool().query(`UPDATE inventory_reservations SET status = 'released' WHERE order_id = $1;`, [order.orderId]);
    await expect(
      transitionOrderLifecycle({ orderId: order.orderId, targetStatus: 'confirmed', actorId: 'a', actorRole: 'admin' })
    ).rejects.toThrow('no longer reserved');
  });

  it('serves stores, deals and parent categories from the database', async () => {
    const byParent = await queryRealCatalog({ categorySlug: parentSlug });
    expect(byParent.products.map((p) => p.id)).toEqual([productId]);
    const tree = await listCatalogCategories({ asTree: false });
    expect(tree.data.find((c) => c.slug === parentSlug)?.productCount).toBe(1);
    expect((await getCategoryBySlug(`cf-child-${uid}`))['breadcrumbs']).toHaveLength(2);

    const slug = (await query('SELECT slug FROM sellers WHERE id = $1;', [sellerId])).slug;
    expect((await getStore(slug))['productCount']).toBeGreaterThan(0);
    expect((await getDeals({ page: 1, limit: 100, category: parentSlug }))['products']).toHaveLength(1);

    await getDbPool().query(`UPDATE sellers SET status = 'suspended' WHERE id = $1;`, [sellerId]);
    await expect(getStore(slug)).rejects.toThrow('Store not found');
    expect((await listStores({ page: 1, limit: 100 })).stores.some((s) => s['id'] === sellerId)).toBe(false);
    await getDbPool().query(`UPDATE sellers SET status = 'approved' WHERE id = $1;`, [sellerId]);
  });

  it('persists contact and newsletter submissions and rate limits them', async () => {
    const post = (route: typeof contactRoute, body: unknown, type = 'application/json') =>
      route(
        new Request('http://localhost:3000/api/x', {
          method: 'POST',
          headers: { 'Content-Type': type, 'x-forwarded-for': '198.51.100.7' },
          body: JSON.stringify(body),
        })
      );
    const message = { name: 'Ann', email: `ann-${uid}@example.com`, subject: 'Hello', message: 'A question for you.' };

    expect((await post(contactRoute, message, 'text/plain')).status).toBe(400);
    expect((await post(contactRoute, message)).status).toBe(201);
    expect((await post(newsletterRoute, { email: message.email })).status).toBe(200);
    expect((await post(newsletterRoute, { email: message.email })).status).toBe(200);
    const saved = await query('SELECT COUNT(*)::int AS n FROM newsletter_subscribers WHERE email = $1;', [message.email]);
    expect(saved.n).toBe(1);

    // Without a trusted proxy every visitor shares one bucket with a much higher ceiling
    process.env['TRUSTED_PROXY'] = 'true';
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await post(contactRoute, message)).status);
    delete process.env['TRUSTED_PROXY'];
    expect(statuses).toContain(429);
  });
});
