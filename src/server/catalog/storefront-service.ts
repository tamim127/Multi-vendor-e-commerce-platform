import type { DbRow } from '@/server/db/client';
import type pg from 'pg';
import { getDbPool } from '@/server/db/client';
import { NotFoundError } from '@/server/security/http';
import { listCatalogCategories, queryRealCatalog } from './catalog-service';
import { visibleProductSql } from './visibility';

/** Public store, brand, category and deal pages. Only approved stores are ever exposed. */

const STORE_SELECT = `
  SELECT s.id, s.name, s.slug, s.tagline, s.description, s.logo_url, s.banner_url, s.is_verified,
         s.rating_avg, s.rating_count, s.positive_feedback_pct, s.country, s.created_at,
         (SELECT COUNT(DISTINCT so.product_id) FROM seller_offers so
          JOIN products p ON p.id = so.product_id
          WHERE so.seller_id = s.id AND ${visibleProductSql('p')}) AS product_count
  FROM sellers s
  WHERE s.status = 'approved'`;

function mapStore(s: DbRow): Record<string, DbRow> {
  return {
    id: s.id,
    name: s.name,
    slug: s.slug,
    tagline: s.tagline || '',
    description: s.description || '',
    logoUrl: s.logo_url || null,
    bannerUrl: s.banner_url || null,
    isVerified: Boolean(s.is_verified),
    rating: {
      average: Number(s.rating_avg || 0),
      count: Number(s.rating_count || 0),
      positiveFeedbackPercent: Number(s.positive_feedback_pct || 100),
    },
    country: s.country || null,
    productCount: Number(s.product_count || 0),
    joinedAt: new Date(s.created_at).toISOString(),
  };
}

export async function listStores(
  params: { q?: string; page: number; limit: number },
  pool?: pg.Pool
): Promise<{ stores: Record<string, DbRow>[]; total: number }> {
  const db = pool || getDbPool();
  const search = params.q?.trim() ? `%${params.q.trim()}%` : null;
  const [rows, count] = await Promise.all([
    db.query(
      `${STORE_SELECT} AND ($1::text IS NULL OR s.name ILIKE $1)
       ORDER BY product_count DESC, s.name ASC LIMIT $2 OFFSET $3;`,
      [search, params.limit, (params.page - 1) * params.limit]
    ),
    db.query<{ n: string }>(
      `SELECT COUNT(*) AS n FROM sellers WHERE status = 'approved' AND ($1::text IS NULL OR name ILIKE $1);`,
      [search]
    ),
  ]);
  return { stores: rows.rows.map(mapStore), total: Number(count.rows[0]?.n || 0) };
}

export async function getStore(slug: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const res = await (pool || getDbPool()).query(`${STORE_SELECT} AND LOWER(s.slug) = LOWER($1) LIMIT 1;`, [slug]);
  if (!res.rows[0]) throw new NotFoundError('Store not found.');
  return mapStore(res.rows[0]);
}

export async function getCategoryBySlug(slug: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const { data } = await listCatalogCategories({ asTree: false }, pool);
  const category = data.find((c) => c.slug.toLowerCase() === slug.toLowerCase());
  if (!category) throw new NotFoundError('Category not found.');

  const breadcrumbs: Array<{ id: string; slug: string; name: unknown }> = [];
  const seen = new Set<string>();
  for (let node = category; node && !seen.has(node.id); node = data.find((c) => c.id === node.parentId)) {
    seen.add(node.id);
    breadcrumbs.unshift({ id: node.id, slug: node.slug, name: node.name });
  }

  return { category, breadcrumbs, children: data.filter((c) => c.parentId === category.id) };
}

export async function getBrandBySlug(slug: string, pool?: pg.Pool): Promise<Record<string, DbRow>> {
  const res = await (pool || getDbPool()).query(
    `SELECT b.*, COUNT(p.id) AS product_count FROM brands b
     LEFT JOIN products p ON p.brand_id = b.id AND ${visibleProductSql('p')}
     WHERE LOWER(b.slug) = LOWER($1) GROUP BY b.id;`,
    [slug]
  );
  const b = res.rows[0];
  if (!b) throw new NotFoundError('Brand not found.');
  return {
    id: b.id,
    name: b.name,
    slug: b.slug,
    logoUrl: b.logo_url || null,
    websiteUrl: b.website || null,
    description: b.description || '',
    isVerified: Boolean(b.is_verified),
    productCount: Number(b.product_count || 0),
  };
}

export async function getDeals(
  params: { page: number; limit: number; category?: string },
  pool?: pg.Pool
): Promise<Record<string, DbRow>> {
  const db = pool || getDbPool();
  const [result, promotions] = await Promise.all([
    queryRealCatalog(
      { dealsOnly: true, sort: 'discount_desc', categorySlug: params.category, page: params.page, limit: params.limit },
      db
    ),
    db.query(
      `SELECT pr.id, pr.name, pr.description, pr.banner_text, pr.discount_percentage, pr.ends_at,
              c.slug AS category_slug
       FROM promotions pr LEFT JOIN categories c ON c.id = pr.target_category_id
       WHERE pr.is_active = true AND pr.starts_at <= NOW() AND (pr.ends_at IS NULL OR pr.ends_at > NOW())
       ORDER BY pr.discount_percentage DESC;`
    ),
  ]);

  return {
    products: result.products,
    total: result.total,
    totalPages: result.totalPages,
    promotions: promotions.rows.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      bannerText: p.banner_text,
      discountPercentage: Number(p.discount_percentage),
      categorySlug: p.category_slug,
      endsAt: p.ends_at ? new Date(p.ends_at).toISOString() : null,
    })),
  };
}
