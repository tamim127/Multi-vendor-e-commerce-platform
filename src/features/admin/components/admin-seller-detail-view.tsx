'use client';

import * as React from 'react';
import Link from 'next/link';
import type { Money } from '@/domains/catalog/types/pricing';
import { DataTable, Facts, formatDate, humanize, money, Panel, StatusBadge } from '@/features/console/ui';
import { DetailPage, History, type AuditEntry } from './admin-detail';
import { Decide, sellerDecisions } from './moderation';

interface Seller {
  id: string;
  name: string;
  slug: string;
  email: string;
  status: string;
  description: string;
  business: Record<'legalName' | 'taxId' | 'registrationNumber' | 'country' | 'contactPhone' | 'payoutAccount', string | null>;
  members: Array<{ customerId: string; name: string; email: string; role: string }>;
  applications: Array<{ id: string; status: string; reviewerNotes: string | null; submittedAt: string }>;
  offers: Array<{ offerId: string; productId: string; productTitle: string; productModerationStatus: string; price: Money; stockQuantity: number }>;
  totals: { offers: number; packages: number; gmv: Money };
  history: AuditEntry[];
}

export function AdminSellerDetailView({ sellerId }: { sellerId: string }): React.JSX.Element {
  return (
    <DetailPage<Seller> url={`/api/admin/sellers/${encodeURIComponent(sellerId)}`} back="/admin/sellers" noun="Seller">
      {(s, reload) => (
        <>
          <Panel
            title={s.name}
            description={s.email}
            actions={
              <Decide
                url="/api/admin/sellers"
                subject={s.name}
                options={sellerDecisions(s.status)}
                body={(status) => ({ sellerId: s.id, status })}
                noteKey="reason"
                onDone={reload}
              />
            }
          >
            <StatusBadge status={s.status} />
            <p className="mt-3 text-sm text-fg-secondary">{s.description}</p>
            {s.status === 'approved' && (
              <Link href={`/store/${s.slug}`} className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
                View public store
              </Link>
            )}
          </Panel>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Business">
              <Facts
                items={[
                  ['Legal name', s.business.legalName || '-'],
                  ['Registration', s.business.registrationNumber || '-'],
                  ['Tax ID', s.business.taxId || '-'],
                  ['Country', s.business.country || '-'],
                  ['Phone', s.business.contactPhone || '-'],
                  ['Payout account', s.business.payoutAccount || '-'],
                  ['Offers', s.totals.offers],
                  ['Packages', s.totals.packages],
                  ['Sales', money(s.totals.gmv)],
                ]}
              />
            </Panel>
            <Panel title="People and applications">
              <ul className="space-y-2 text-sm">
                {s.members.map((m) => (
                  <li key={m.customerId}>
                    <Link href={`/admin/customers/${encodeURIComponent(m.customerId)}`} className="font-semibold text-primary hover:underline">
                      {m.name}
                    </Link>{' '}
                    <span className="text-fg-muted">
                      {m.email}, {humanize(m.role)}
                    </span>
                  </li>
                ))}
              </ul>
              <ul className="mt-4 space-y-2 border-t border-border-subtle pt-4 text-sm">
                {s.applications.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={a.status} />
                    <span>Submitted {formatDate(a.submittedAt)}</span>
                    {a.reviewerNotes && <span className="w-full text-fg-muted">{a.reviewerNotes}</span>}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
          <Panel title="Offers">
            {s.offers.length === 0 ? (
              <p className="text-sm text-fg-muted">No offers yet.</p>
            ) : (
              <DataTable
                label="Offers"
                rows={s.offers}
                rowKey={(o) => o.offerId}
                columns={[
                  {
                    header: 'Product',
                    cell: (o) => (
                      <Link href={`/admin/products/${encodeURIComponent(o.productId)}`} className="text-primary hover:underline">
                        {o.productTitle}
                      </Link>
                    ),
                  },
                  { header: 'Price', cell: (o) => money(o.price) },
                  { header: 'Stock', cell: (o) => o.stockQuantity },
                  { header: 'Moderation', cell: (o) => <StatusBadge status={o.productModerationStatus} /> },
                ]}
              />
            )}
          </Panel>
          <History entries={s.history} />
        </>
      )}
    </DetailPage>
  );
}
