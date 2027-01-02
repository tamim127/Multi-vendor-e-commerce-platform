import type { DbRow } from '@/server/db/client';
import crypto from 'node:crypto';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { closeDbPool, getDbPool } from '@/server/db/client';
import { importCatalog } from '@/server/catalog/importer';
import { moderateProduct, moderateSeller } from '@/server/admin/admin-service';
import { submitSellerOnboardingApplication } from '@/server/seller/seller-service';
import { getRealProductDetail, queryRealCatalog, searchCatalogSuggestions } from '@/server/catalog/catalog-service';
import { addCartItem, getPersistedCart } from '@/server/commerce/cart-service';
import { placeMultiVendorOrder, MAX_OPEN_UNPAID_ORDERS } from '@/server/commerce/order-service';
import { expireStaleReservations } from '@/server/commerce/inventory-service';
import { resetRateLimitsForTests } from '@/server/security/rate-limiter';
import { TEST_DATABASE_URL } from './test-helper';

import { POST as registerRoute } from '@/app/api/auth/register/route';
import { GET as listProductsRoute, POST as createProductRoute } from '@/app/api/seller/products/route';

describe('Security gaps: reservations, seller approval, moderation', () => {
  const uid = crypto.randomUUID().slice(0, 8);
  const productId = `prod-gap-${uid}`;
  const offerId = `off-gap-${uid}`;
  const sellerId = `sel-gap-${uid}`;
  const admin = { actorId: 'test-admin', actorName: 'Test Admin', actorRole: 'super_admin' };
  const address = { name: 'A B', street: '1 Main St', city: 'Austin', state: 'TX', postalCode: '78701', country: 'US' };

  const reserve = (customerId: string) =>
    placeMultiVendorOrder({
      customerId,
      items: [{ offerId, productId, sellerId, quantity: 1 }],
      shippingAddress: address,
      paymentMethod: 'credit_card',
      mode: 'reserve',
    });

  const offerStock = async () =>
    (await getDbPool().query('SELECT stock_quantity, reserved_quantity FROM seller_offers WHERE id = $1;', [offerId]))
      .rows[0];

  beforeAll(async () => {
    process.env['DATABASE_URL'] = TEST_DATABASE_URL;
    await closeDbPool();
    resetRateLimitsForTests();
    await importCatalog({
      products: [
        {
          id: productId,
          slug: `gap-item-${uid}`,
          title: { en: `Gapitem ${uid}` },
          description: { en: 'Security integration test item.' },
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
          sellerSku: `SKU-GAP-${uid}`,
          price: { amountMinor: 5000, currency: 'USD' },
          inventory: { available: 20, state: 'in_stock' },
          condition: 'new',
          isBuyBoxWinner: true,
        } as DbRow,
      ],
      pool: getDbPool(),
    });
  });

  afterAll(async () => {
    await closeDbPool();
  });

  it('caps open unpaid orders, even when requested in parallel', async () => {
    const customerId = `cust-cap-${uid}`;
    const outcomes = await Promise.allSettled(
      Array.from({ length: MAX_OPEN_UNPAID_ORDERS + 2 }, () => reserve(customerId))
    );
    expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(MAX_OPEN_UNPAID_ORDERS);
    expect((await offerStock()).reserved_quantity).toBe(MAX_OPEN_UNPAID_ORDERS);
  });

  it('expires reservations, frees stock and cancels the unpaid order with its packages', async () => {
    const order = await reserve(`cust-exp-${uid}`);
    await getDbPool().query(
      `UPDATE inventory_reservations SET expires_at = NOW() - INTERVAL '1 minute' WHERE offer_id = $1;`,
      [offerId]
    );
    await expireStaleReservations();

    expect(await offerStock()).toMatchObject({ stock_quantity: 20, reserved_quantity: 0 });
    const row = await getDbPool().query(
      `SELECT o.status, sp.status AS package_status FROM orders o
       JOIN seller_packages sp ON sp.order_id = o.id WHERE o.id = $1;`,
      [order.orderId]
    );
    expect(row.rows[0]).toMatchObject({ status: 'cancelled', package_status: 'cancelled' });
  });

  it('lets a pending seller read but not sell until an admin approves them', async () => {
    const res = await registerRoute(
      new Request('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: `pending-${uid}@example.com`,
          password: 'PendingPassword!2026',
          confirmPassword: 'PendingPassword!2026',
          firstName: 'Pen',
          lastName: 'Ding',
          acceptTerms: true,
        }),
      })
    );
    const { token, customer } = (await res.json()).data;
    const application = await submitSellerOnboardingApplication(customer.id, {
      storeName: `Pending ${uid}`,
      storeSlug: `pending-${uid}`,
      storeDescription: 'Awaiting review',
      businessInfo: {},
      contactEmail: `store-${uid}@example.com`,
    });

    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
    const url = 'http://localhost:3000/api/seller/products';
    const create = (extra: Record<string, unknown>) =>
      createProductRoute(
        new Request(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({ title: 'Cheap copy', sku: `SKU-P-${uid}`, priceMinor: 1, ...extra }),
        })
      );

    expect((await listProductsRoute(new Request(url, { headers }))).status).toBe(200);
    expect((await create({ productId })).status).toBe(403);

    await moderateSeller({ sellerId: application['seller_id'], status: 'approved', ...admin });
    expect((await create({ productId: 'prod-does-not-exist' })).status).toBe(400);
    expect((await create({ productId })).status).toBe(201);
  });

  it('hides unapproved products and suspended sellers from shoppers', async () => {
    const shopper = { customerId: `cust-hide-${uid}` };
    await getDbPool().query(
      `INSERT INTO customers (id, email, password_hash, first_name, last_name)
       VALUES ($1, $2, 'x', 'H', 'I');`,
      [shopper.customerId, `hide-${uid}@example.com`]
    );
    const add = () => addCartItem(shopper, { productId, offerId, quantity: 1 });
    const listed = async () =>
      (await queryRealCatalog({ query: uid })).products.some((p) => p.id === productId);

    await add();
    expect(await listed()).toBe(true);

    await moderateProduct({ productId, moderationStatus: 'rejected', ...admin });
    expect(await listed()).toBe(false);
    expect(await getRealProductDetail(productId)).toBeNull();
    expect((await searchCatalogSuggestions(uid)).products).toHaveLength(0);
    expect((await getPersistedCart(shopper)).cart.items).toHaveLength(0);
    await expect(add()).rejects.toThrow('unavailable');
    await expect(reserve(shopper.customerId)).rejects.toThrow('not available');

    await moderateProduct({ productId, moderationStatus: 'approved', ...admin });
    await moderateSeller({ sellerId, status: 'suspended', ...admin });
    const detail = await getRealProductDetail(productId);
    expect(detail?.offers.some((o) => o.offerId === offerId)).toBe(false);
    await expect(add()).rejects.toThrow('unavailable');
    await expect(reserve(shopper.customerId)).rejects.toThrow('not available');
  });
});
