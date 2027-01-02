import type { DbRow } from '@/server/db/client';
import crypto from 'node:crypto';
import type pg from 'pg';
import { getDbPool, withTransaction } from '@/server/db/client';
import { visibleProductSql } from '@/server/catalog/visibility';
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/security/http';

async function resolveProductId(db: pg.Pool | pg.PoolClient, idOrSlug: string): Promise<string> {
  const res = await db.query<{ id: string }>(
    `SELECT p.id FROM products p WHERE (p.id = $1 OR p.slug = $1) AND ${visibleProductSql('p')};`,
    [idOrSlug]
  );
  if (!res.rows[0]) throw new NotFoundError('Product not found.');
  return res.rows[0].id;
}

async function hasReceived(db: pg.Pool | pg.PoolClient, customerId: string, productId: string): Promise<boolean> {
  const res = await db.query(
    `SELECT 1 FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN seller_packages sp ON sp.id = oi.package_id
     WHERE o.customer_id = $1 AND oi.product_id = $2 AND sp.status = 'delivered' LIMIT 1;`,
    [customerId, productId]
  );
  return res.rows.length > 0;
}

function mapReview(r: DbRow): Record<string, DbRow> {
  return {
    id: r.id,
    productId: r.product_id,
    authorName: r.customer_name,
    rating: Number(r.rating),
    title: r.title,
    content: r.comment,
    status: r.status,
    isVerifiedPurchase: Boolean(r.is_verified_purchase),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function listProductReviews(
  params: { product: string; page: number; limit: number; viewerId?: string },
  pool?: pg.Pool
): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const productId = await resolveProductId(db, params.product);
  const [rows, dist] = await Promise.all([
    db.query(
      `SELECT * FROM reviews WHERE product_id = $1 AND status = 'approved'
       ORDER BY created_at DESC LIMIT $2 OFFSET $3;`,
      [productId, params.limit, (params.page - 1) * params.limit]
    ),
    db.query<{ rating: number; n: string }>(
      `SELECT rating, COUNT(*) AS n FROM reviews WHERE product_id = $1 AND status = 'approved' GROUP BY rating;`,
      [productId]
    ),
  ]);

  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let sum = 0;
  for (const d of dist.rows) {
    distribution[d.rating] = Number(d.n);
    count += Number(d.n);
    sum += d.rating * Number(d.n);
  }

  let viewer: { canReview: boolean; ownReview: Record<string, DbRow> | null } | null = null;
  if (params.viewerId) {
    const own = await db.query('SELECT * FROM reviews WHERE product_id = $1 AND customer_id = $2 LIMIT 1;', [
      productId,
      params.viewerId,
    ]);
    viewer = {
      canReview: !own.rows[0] && (await hasReceived(db, params.viewerId, productId)),
      ownReview: own.rows[0] ? mapReview(own.rows[0]) : null,
    };
  }

  return {
    summary: { average: count ? Math.round((sum / count) * 100) / 100 : 0, count, distribution },
    reviews: rows.rows.map(mapReview),
    viewer,
  };
}

export async function createReview(
  customer: { id: string; firstName: string; lastName: string },
  input: { productId: string; rating: number; title: string; comment: string },
  pool?: pg.Pool
): Promise<Record<string, DbRow>> {
  return withTransaction(
    async (client) => {
      const productId = await resolveProductId(client, input.productId);
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1));', [`review:${customer.id}:${productId}`]);
      if (!(await hasReceived(client, customer.id, productId))) {
        throw new ForbiddenError('Only customers who received this product can review it.');
      }
      const own = await client.query('SELECT 1 FROM reviews WHERE product_id = $1 AND customer_id = $2;', [
        productId,
        customer.id,
      ]);
      if (own.rows.length > 0) throw new ConflictError('You have already reviewed this product.');

      const name = `${customer.firstName} ${customer.lastName.slice(0, 1)}.`.slice(0, 128);
      const res = await client.query(
        `INSERT INTO reviews (id, product_id, customer_id, customer_name, rating, title, comment)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *;`,
        [
          `rev-${crypto.randomUUID().slice(0, 12)}`,
          productId,
          customer.id,
          name,
          input.rating,
          input.title.trim(),
          input.comment.trim(),
        ]
      );
      return mapReview(res.rows[0]);
    },
    undefined,
    pool
  );
}

/** Edits the author's own review. A moderated (rejected or flagged) review stays moderated. */
export async function updateOwnReview(
  customerId: string,
  input: { reviewId: string; rating?: number; title?: string; comment?: string },
  pool?: pg.Pool
): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const res = await db.query(
    `UPDATE reviews SET rating = COALESCE($3, rating), title = COALESCE($4, title),
                        comment = COALESCE($5, comment), updated_at = NOW()
     WHERE id = $1 AND customer_id = $2 RETURNING *;`,
    [input.reviewId, customerId, input.rating ?? null, input.title?.trim() ?? null, input.comment?.trim() ?? null]
  );
  if (!res.rows[0]) throw new NotFoundError('Review not found.');
  return mapReview(res.rows[0]);
}
