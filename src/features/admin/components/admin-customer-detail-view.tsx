'use client';

import * as React from 'react';
import Link from 'next/link';
import type { Money } from '@/domains/catalog/types/pricing';
import { DataTable, Facts, formatDate, humanize, money, Panel, StatusBadge } from '@/features/console/ui';
import { DetailPage, History, type AuditEntry } from './admin-detail';
import { customerDecisions, Decide } from './moderation';

interface Customer {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  status: string;
  role: string;
  adminRole: string | null;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  ordersCount: number;
  totalSpent: Money;
  orders: Array<{ orderId: string; status: string; paymentStatus: string; itemCount: number; grandTotal: Money; createdAt: string }>;
  addresses: Array<{ id: string; fullName: string; streetAddress: string; city: string; countryCode: string }>;
  returns: Array<{ returnId: string; orderId: string; status: string }>;
  refunds: Array<{ refundId: string; orderId: string; status: string; amount: Money }>;
  history: AuditEntry[];
}

const orderLink = (id: string) => (
  <Link href={`/admin/orders/${encodeURIComponent(id)}`} className="font-semibold text-primary hover:underline">
    {id}
  </Link>
);

export function AdminCustomerDetailView({ customerId }: { customerId: string }): React.JSX.Element {
  return (
    <DetailPage<Customer> url={`/api/admin/customers/${encodeURIComponent(customerId)}`} back="/admin/customers" noun="Customer">
      {(c, reload) => (
        <>
          <Panel
            title={c.name}
            description={c.email}
            actions={
              <Decide
                url="/api/admin/customers"
                subject={c.email}
                options={customerDecisions(c.status)}
                body={(status) => ({ customerId: c.id, status })}
                noteKey="note"
                onDone={reload}
              />
            }
          >
            <StatusBadge status={c.status} />
          </Panel>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Account">
              <Facts
                items={[
                  ['Role', humanize(c.adminRole ?? c.role)],
                  ['Email verified', c.emailVerified ? 'Yes' : 'No'],
                  ['Phone', c.phone || '-'],
                  ['Joined', formatDate(c.createdAt)],
                  ['Last sign in', formatDate(c.lastLoginAt, true)],
                  ['Orders', c.ordersCount],
                  ['Total spent', money(c.totalSpent)],
                ]}
              />
            </Panel>
            <Panel title="Addresses">
              {c.addresses.length === 0 ? (
                <p className="text-sm text-fg-muted">No saved addresses.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {c.addresses.map((a) => (
                    <li key={a.id}>
                      <strong>{a.fullName}</strong>
                      <span className="block text-fg-muted">
                        {a.streetAddress}, {a.city}, {a.countryCode}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          <Panel title="Orders">
            {c.orders.length === 0 ? (
              <p className="text-sm text-fg-muted">No orders.</p>
            ) : (
              <DataTable
                label="Orders"
                rows={c.orders}
                rowKey={(o) => o.orderId}
                columns={[
                  { header: 'Order', cell: (o) => orderLink(o.orderId) },
                  { header: 'Placed', cell: (o) => formatDate(o.createdAt) },
                  { header: 'Total', cell: (o) => money(o.grandTotal) },
                  { header: 'Status', cell: (o) => <StatusBadge status={o.status} /> },
                ]}
              />
            )}
          </Panel>
          {(c.returns.length > 0 || c.refunds.length > 0) && (
            <Panel title="Returns and refunds">
              <ul className="space-y-2 text-sm">
                {c.returns.map((r) => (
                  <li key={r.returnId} className="flex flex-wrap items-center gap-2">
                    Return on {orderLink(r.orderId)} <StatusBadge status={r.status} />
                  </li>
                ))}
                {c.refunds.map((r) => (
                  <li key={r.refundId} className="flex flex-wrap items-center gap-2">
                    Refund of {money(r.amount)} on {orderLink(r.orderId)} <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <History entries={c.history} />
        </>
      )}
    </DetailPage>
  );
}
