'use client';

import * as React from 'react';
import Link from 'next/link';
import type { Money } from '@/domains/catalog/types/pricing';
import { DataTable, Facts, formatDate, money, Notice, Panel, StatusBadge } from '@/features/console/ui';
import { DetailPage, History, type AuditEntry } from './admin-detail';
import { Decide, productDecisions } from './moderation';

interface Product {
  id: string;
  slug: string;
  sku: string;
  title: { en: string };
  description: { en: string };
  brand: { name: string } | null;
  category: { name: string } | null;
  specifications: unknown;
  images: string[];
  isActive: boolean;
  moderationStatus: string;
  moderationReason: string | null;
  rating: { average: number; count: number };
  offers: Array<{
    offerId: string;
    sellerId: string;
    sellerName: string;
    sku: string;
    price: Money;
    stockQuantity: number;
    reservedQuantity: number;
  }>;
  sales: { unitsSold: number; revenue: Money };
  history: AuditEntry[];
  createdAt: string;
}

export function AdminProductDetailView({ productId }: { productId: string }): React.JSX.Element {
  return (
    <DetailPage<Product> url={`/api/admin/products/${encodeURIComponent(productId)}`} back="/admin/products" noun="Product">
      {(p, reload) => (
        <>
          <Panel
            title={p.title.en}
            description={p.sku}
            actions={
              <Decide
                url="/api/admin/products"
                subject={p.title.en}
                options={productDecisions(p.moderationStatus)}
                body={(moderationStatus) => ({ productId: p.id, moderationStatus })}
                noteKey="reason"
                onDone={reload}
              />
            }
          >
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={p.moderationStatus} />
              {!p.isActive && <StatusBadge status="hidden" label="Inactive" />}
            </div>
            {p.moderationReason && <Notice tone="warning" className="mt-3">{p.moderationReason}</Notice>}
            <div className="mt-4 flex gap-2 overflow-x-auto" data-lenis-prevent="">
              {p.images.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className="size-28 shrink-0 rounded-xl object-cover" />
              ))}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-fg-secondary">{p.description.en}</p>
            {p.moderationStatus === 'approved' && p.isActive && (
              <Link href={`/products/${p.slug}`} className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
                View public page
              </Link>
            )}
          </Panel>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Facts">
              <Facts
                items={[
                  ['Brand', p.brand?.name ?? '-'],
                  ['Category', p.category?.name ?? '-'],
                  ['Rating', `${p.rating.average.toFixed(1)} (${p.rating.count})`],
                  ['Units sold', p.sales.unitsSold],
                  ['Revenue', money(p.sales.revenue)],
                  ['Created', formatDate(p.createdAt)],
                ]}
              />
            </Panel>
            <History entries={p.history} />
          </div>
          <Panel title="Offers">
            {p.offers.length === 0 ? (
              <p className="text-sm text-fg-muted">No seller offers this product.</p>
            ) : (
              <DataTable
                label="Offers"
                rows={p.offers}
                rowKey={(o) => o.offerId}
                columns={[
                  {
                    header: 'Seller',
                    cell: (o) => (
                      <Link href={`/admin/sellers/${encodeURIComponent(o.sellerId)}`} className="text-primary hover:underline">
                        {o.sellerName}
                      </Link>
                    ),
                  },
                  { header: 'SKU', cell: (o) => o.sku },
                  { header: 'Price', cell: (o) => money(o.price) },
                  { header: 'Stock', cell: (o) => `${o.stockQuantity} (${o.reservedQuantity} reserved)` },
                ]}
              />
            )}
          </Panel>
        </>
      )}
    </DetailPage>
  );
}
