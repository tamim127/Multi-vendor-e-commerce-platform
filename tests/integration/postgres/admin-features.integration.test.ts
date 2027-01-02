// @vitest-environment node
import type { DbRow } from '@/server/db/client';
import crypto from 'node:crypto';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { closeDbPool, getDbPool } from '@/server/db/client';
import { resetRateLimitsForTests } from '@/server/security/rate-limiter';
import { TEST_DATABASE_URL, migrateForTests } from './test-helper';
import { POST as couponRoute } from '@/app/api/admin/coupons/route';
import { POST as promotionRoute, PATCH as togglePromotion } from '@/app/api/admin/promotions/route';
import { PATCH as reviewReturn } from '@/app/api/admin/returns/route';
import { GET as customerList } from '@/app/api/admin/customers/route';
import { listCustomerOrders } from '@/server/customer/customer-service';
import { pruneExpiredSessions } from '@/server/auth/session-service';
import { importCatalog } from '@/server/catalog/importer';

import { POST as registerRoute } from '@/app/api/auth/register/route';
import { GET as productDetail } from '@/app/api/admin/products/[id]/route';
import { GET as sellerDetail } from '@/app/api/admin/sellers/[id]/route';
import { GET as orderDetail } from '@/app/api/admin/orders/[id]/route';
import { GET as customerDetail } from '@/app/api/admin/customers/[id]/route';
import { GET as contactList } from '@/app/api/admin/contact-messages/route';
import { GET as affiliateList } from '@/app/api/admin/affiliate-applications/route';
import { GET as newsletterList } from '@/app/api/admin/newsletter-subscribers/route';

describe('Admin features', () => {
  const uid = crypto.randomUUID().slice(0, 8);
  let admin = { id: '', token: '' };
  let customer = { id: '', token: '' };

  const register = async (name: string) => {
    const res = await registerRoute(
      new Request('http://localhost/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: `${name}-${uid}@example.com`,
          password: 'StrongPassword!2026',
          firstName: name,
          lastName: 'T',
          acceptTerms: true,
        }),
      })
    );
    const { data } = await res.json();
    return { id: data.customer.id as string, token: data.token as string };
  };
  const as = (token: string, url = 'http://localhost/api/admin') =>
    new Request(url, { headers: { Authorization: `Bearer ${token}` } });
  const one = (id: string) => ({ params: Promise.resolve({ id }) });
  const first = async (table: string) =>
    (await getDbPool().query(`SELECT id FROM ${table} LIMIT 1;`)).rows[0]?.id as string | undefined;

  beforeAll(async () => {
    process.env['DATABASE_URL'] = TEST_DATABASE_URL;
    await closeDbPool();
    await migrateForTests(getDbPool());
    resetRateLimitsForTests();
    admin = await register('adminfeat');
    customer = await register('custfeat');
    await getDbPool().query(`UPDATE customers SET role = 'admin', admin_role = 'super_admin' WHERE id = $1;`, [
      admin.id,
    ]);
  }, 60000);

  afterAll(async () => {
    await closeDbPool();
  });

  it('serves detail records, 404 for unknown ids and 403 for non-admins', async () => {
    const orderId = `ord-adm-${uid}`;
    await getDbPool().query(
      `INSERT INTO orders (id, customer_id, items_subtotal_minor, grand_total_minor, status, shipping_address)
       VALUES ($1, $2, 100, 100, 'confirmed', '{}');`,
      [orderId, customer.id]
    );
    const sellerId = `sel-adm-${uid}`;
    await getDbPool().query('INSERT INTO sellers (id, name, slug, email, tax_id) VALUES ($1, $1, $1, $2, $3);', [
      sellerId,
      `${sellerId}@example.com`,
      '123456789',
    ]);

    const cases = [
      [productDetail, await first('products')],
      [sellerDetail, sellerId],
      [orderDetail, orderId],
      [customerDetail, customer.id],
    ] as const;

    for (const [route, id] of cases) {
      if (id) {
        const ok = await route(as(admin.token), one(id));
        expect(ok.status).toBe(200);
        const body = JSON.stringify(await ok.json());
        expect(body).not.toMatch(/password_hash|argon2|123456789/);
      }
      expect((await route(as(admin.token), one('nope'))).status).toBe(404);
      expect((await route(as(customer.token), one('nope'))).status).toBe(403);
    }
  }, 30000);

  it('lists public form submissions for admins only', async () => {
    for (const route of [contactList, affiliateList, newsletterList]) {
      expect((await route(as(customer.token))).status).toBe(403);
      const res = await route(as(admin.token, 'http://localhost/api/admin/x?limit=5'));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.meta).toMatchObject({ page: 1, limit: 5 });
      expect(Array.isArray(json.data)).toBe(true);
    }
  });

  const send = (method: string, body: unknown, token = admin.token) =>
    new Request('http://localhost/api/admin/x', {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  const future = new Date(Date.now() + 86_400_000).toISOString();

  it('creates coupons with limits and rejects impossible ones', async () => {
    const ok = await couponRoute(
      send('POST', {
        mode: 'create',
        code: `adm${uid}`,
        discountType: 'percentage',
        discountValue: 10,
        maxDiscountMinor: 500,
        usageLimit: 100,
        perCustomerLimit: 1,
        expiresAt: future,
      })
    );
    expect(ok.status).toBe(201);
    expect((await ok.json()).data).toMatchObject({ max_discount_minor: 500, usage_limit: 100, per_customer_limit: 1 });

    for (const bad of [{ discountValue: 101 }, { discountValue: 5, expiresAt: '2020-01-01T00:00:00Z' }]) {
      const res = await couponRoute(send('POST', { mode: 'create', code: `bad${uid}`, ...bad }));
      expect(res.status).toBe(400);
    }
  });

  it('creates a scheduled promotion for a category and toggles it', async () => {
    const category = await first('categories');
    const res = await promotionRoute(
      send('POST', { name: `Promo ${uid}`, discountPercentage: 5, targetCategoryId: category, startsAt: future })
    );
    expect(res.status).toBe(201);
    const { data } = await res.json();
    expect(data.target_category_id).toBe(category ?? null);

    const off = await togglePromotion(send('PATCH', { promotionId: data.id }));
    expect((await off.json()).data.is_active).toBe(false);
    const on = await togglePromotion(send('PATCH', { promotionId: data.id, isActive: true }));
    expect((await on.json()).data.is_active).toBe(true);
    expect((await togglePromotion(send('PATCH', { promotionId: 'prm-none' }))).status).toBe(404);
    expect((await togglePromotion(send('PATCH', { promotionId: data.id }, customer.token))).status).toBe(403);
    await getDbPool().query('DELETE FROM promotions WHERE id = $1;', [data.id]);
  });

  it('refunds on approval and restocks on completion, once each', async () => {
    const db = getDbPool();
    const ids = { p: `prod-ret-${uid}`, s: `sel-ret-${uid}`, o: `off-ret-${uid}`, ord: `ord-ret-${uid}` };
    await importCatalog({
      products: [
        {
          id: ids.p,
          slug: ids.p,
          title: { en: ids.p },
          description: { en: 'Return test item.' },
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
          id: ids.o,
          productId: ids.p,
          sellerId: ids.s,
          sellerSku: ids.o,
          price: { amountMinor: 1000, currency: 'USD' },
          inventory: { available: 3, state: 'low_stock' },
          condition: 'new',
        } as DbRow,
      ],
      pool: db,
    });
    await db.query(
      `INSERT INTO orders (id, customer_id, items_subtotal_minor, discount_total_minor, grand_total_minor, status, shipping_address)
       VALUES ($1, $2, 2000, 200, 1800, 'delivered', '{}');`,
      [ids.ord, customer.id]
    );
    await db.query(
      `INSERT INTO order_items (id, order_id, seller_id, product_id, offer_id, sku, title, unit_price_minor, quantity, line_total_minor)
       VALUES ($1, $2, $3, $4, $5, 'sku', 'item', 1000, 2, 2000);`,
      [`oi-${uid}`, ids.ord, ids.s, ids.p, ids.o]
    );
    const returnId = `ret-${uid}`;
    await db.query(
      `INSERT INTO return_requests (id, order_id, customer_id, reason, refund_amount_minor) VALUES ($1, $2, $3, 'broken', 900);`,
      [returnId, ids.ord, customer.id]
    );
    await db.query('INSERT INTO return_request_items (return_id, order_item_id, quantity) VALUES ($1, $2, 1);', [
      returnId,
      `oi-${uid}`,
    ]);

    const move = (status: string) => reviewReturn(send('PATCH', { returnId, status }));
    const stock = async () =>
      (await db.query('SELECT stock_quantity FROM seller_offers WHERE id = $1;', [ids.o])).rows[0].stock_quantity;

    expect((await move('completed')).status).toBe(409); // not approved yet
    expect((await move('approved')).status).toBe(200);
    expect((await move('approved')).status).toBe(409);
    const refunds = await db.query('SELECT amount_minor, status FROM refund_requests WHERE order_id = $1;', [ids.ord]);
    expect(refunds.rows).toEqual([{ amount_minor: 900, status: 'pending' }]);
    expect(await stock()).toBe(3);

    expect((await move('completed')).status).toBe(200);
    expect(await stock()).toBe(4);
    expect((await move('completed')).status).toBe(409);
    expect(await stock()).toBe(4);

    const orders = await listCustomerOrders(customer.id);
    expect(orders.find((o) => o.orderId === ids.ord)?.discountTotal?.amountMinor).toBe(200);
  }, 30000);

  it('leaves cancelled and unpaid orders out of customer spend', async () => {
    const buyer = await register('spender');
    for (const [i, status] of ['delivered', 'cancelled', 'pending_payment'].entries()) {
      await getDbPool().query(
        `INSERT INTO orders (id, customer_id, items_subtotal_minor, grand_total_minor, status, shipping_address)
         VALUES ($1, $2, 700, 700, $3, '{}');`,
        [`ord-sp${i}-${uid}`, buyer.id, status]
      );
    }
    const { data } = await (await customerList(as(admin.token))).json();
    expect(data.find((c: DbRow) => c.id === buyer.id).totalSpent.amountMinor).toBe(700);
  });

  it('prunes long-expired sessions only', async () => {
    const db = getDbPool();
    await db.query(
      `INSERT INTO user_sessions (id, customer_id, token_hash, csrf_token_hash, expires_at)
       VALUES ($1, $2, $1, 'x', NOW() - INTERVAL '40 days');`,
      [`sess-old-${uid}`, customer.id]
    );
    expect(await pruneExpiredSessions(db)).toBeGreaterThanOrEqual(1);
    const left = await db.query('SELECT id FROM user_sessions WHERE customer_id = $1;', [customer.id]);
    expect(left.rows.length).toBeGreaterThan(0);
  });
});
