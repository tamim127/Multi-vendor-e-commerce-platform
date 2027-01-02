import type pg from 'pg';
import { AppError } from '@/server/security/http';

export const TAX_RATE = 0.0825;
export const EXPRESS_FEE_PER_PACKAGE_MINOR = 1500;

export interface PriceLine {
  productId: string;
  lineTotalMinor: number;
}

export interface DiscountResult {
  promotionDiscountMinor: number;
  couponDiscountMinor: number;
  discountTotalMinor: number;
  coupon: { id: string; code: string } | null;
}

export class CouponError extends AppError {
  constructor(message: string) {
    super(message, 400, 'COUPON_INVALID');
  }
}

/** Best active promotion per line, matching the product's category or any ancestor of it. */
async function promotionDiscountMinor(db: pg.Pool | pg.PoolClient, lines: PriceLine[]): Promise<number> {
  const promos = await db.query<{ discount_percentage: number; target_category_id: string | null }>(
    `SELECT discount_percentage, target_category_id FROM promotions
     WHERE is_active = true AND discount_percentage > 0
       AND starts_at <= NOW() AND (ends_at IS NULL OR ends_at > NOW());`
  );
  if (promos.rows.length === 0) return 0;

  const cats = await db.query<{ product_id: string; id: string }>(
    `WITH RECURSIVE up AS (
       SELECT p.id AS product_id, p.category_id AS id FROM products p WHERE p.id = ANY($1)
       UNION
       SELECT up.product_id, c.parent_id FROM up JOIN categories c ON c.id = up.id WHERE c.parent_id IS NOT NULL
     )
     SELECT product_id, id FROM up;`,
    [lines.map((l) => l.productId)]
  );

  return lines.reduce((total, line) => {
    const ancestors = new Set(cats.rows.filter((c) => c.product_id === line.productId).map((c) => c.id));
    const best = promos.rows
      .filter((p) => !p.target_category_id || ancestors.has(p.target_category_id))
      .reduce((max, p) => Math.max(max, Number(p.discount_percentage)), 0);
    return total + Math.round((line.lineTotalMinor * best) / 100);
  }, 0);
}

/**
 * Promotions apply first, then one coupon on what is left. With `lock`, the coupon
 * row is held until commit so usage limits cannot be raced.
 */
export async function computeDiscounts(
  db: pg.Pool | pg.PoolClient,
  params: { lines: PriceLine[]; customerId: string; currency: string; couponCode?: string | null; lock?: boolean }
): Promise<DiscountResult> {
  const subtotal = params.lines.reduce((sum, l) => sum + l.lineTotalMinor, 0);
  const promo = await promotionDiscountMinor(db, params.lines);
  const result: DiscountResult = {
    promotionDiscountMinor: promo,
    couponDiscountMinor: 0,
    discountTotalMinor: promo,
    coupon: null,
  };

  const code = params.couponCode?.trim().toUpperCase();
  if (!code) return result;

  const res = await db.query(
    `SELECT *, (starts_at <= NOW()) AS started, (expires_at IS NOT NULL AND expires_at <= NOW()) AS expired
     FROM coupons WHERE UPPER(code) = $1 ${params.lock ? 'FOR UPDATE' : ''};`,
    [code]
  );
  const c = res.rows[0];
  if (!c || !c.is_active || !c.started) throw new CouponError('This coupon code is not valid.');
  if (c.expired) throw new CouponError('This coupon has expired.');
  if (subtotal < Number(c.min_order_minor)) {
    throw new CouponError(`This coupon needs an order of at least ${(c.min_order_minor / 100).toFixed(2)}.`);
  }
  if (c.usage_limit !== null && Number(c.current_usage_count) >= Number(c.usage_limit)) {
    throw new CouponError('This coupon has reached its usage limit.');
  }
  if (c.per_customer_limit !== null) {
    const used = await db.query<{ n: string }>(
      `SELECT COUNT(*) AS n FROM coupon_redemptions
       WHERE coupon_id = $1 AND customer_id = $2 AND status = 'applied';`,
      [c.id, params.customerId]
    );
    if (Number(used.rows[0]?.n || 0) >= Number(c.per_customer_limit)) {
      throw new CouponError('You have already used this coupon.');
    }
  }

  const base = subtotal - promo;
  let amount: number;
  if (c.discount_type === 'percentage') {
    amount = Math.round((base * Math.min(100, Number(c.discount_value))) / 100);
  } else {
    // Fixed amounts are stored in the platform currency
    if (params.currency !== 'USD') throw new CouponError('This coupon applies to USD orders only.');
    amount = Number(c.discount_value);
  }
  if (c.max_discount_minor !== null) amount = Math.min(amount, Number(c.max_discount_minor));
  amount = Math.max(0, Math.min(amount, base));

  result.couponDiscountMinor = amount;
  result.discountTotalMinor = promo + amount;
  result.coupon = { id: c.id, code: c.code };
  return result;
}
