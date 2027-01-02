'use client';

import * as React from 'react';
import Link from 'next/link';
import { Heart, MapPin, Package } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { useWishlist } from '@/features/wishlist';
import { useI18n } from '@/lib/i18n';
import { RecentlyViewedSection } from '@/features/recently-viewed';
import { Stagger } from '@/components/motion/reveal';
import { Button } from '@/components/ui/button/button';
import { EmptyState, StatCard } from '@/components/ui/page/page';
import { useApi } from '@/features/console/api';
import { Notice, Panel, QueryView } from '@/features/console/ui';
import { OrderRow, type ApiOrder } from './order-shared';

export function AccountDashboardView(): React.JSX.Element {
  const { customer, addresses } = useAuth();
  const { itemCount: wishlistCount } = useWishlist();
  const { t } = useI18n();
  const orders = useApi<ApiOrder[]>('/api/orders');

  const stats = [
    { label: t('account.totalOrders'), value: orders.data?.length ?? 0, href: '/account/orders', icon: Package },
    { label: t('account.wishlist'), value: wishlistCount, href: '/account/wishlist', icon: Heart },
    { label: t('account.addresses'), value: addresses.length, href: '/account/addresses', icon: MapPin },
  ];

  return (
    <div className="space-y-6">
      <div className="dark relative overflow-hidden rounded-3xl border border-border-subtle bg-canvas p-6 text-fg-primary sm:p-8">
        <div aria-hidden="true" className="absolute -end-16 -top-16 size-56 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h2 className="font-serif text-2xl font-semibold tracking-tight">
              {t('account.welcome')}, {customer?.firstName}
            </h2>
            <p className="mt-1 truncate text-sm text-fg-muted">{customer?.email}</p>
          </div>
          <Button asChild variant="gold" size="lg">
            <Link href="/products">Continue shopping</Link>
          </Button>
        </div>
      </div>

      {customer && !customer.emailVerified && (
        <Notice tone="warning">
          Your email address is not verified.{' '}
          <Link href="/verify-email" className="font-semibold text-primary hover:underline">
            Verify it now
          </Link>
        </Notice>
      )}

      <Stagger className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.href} href={s.href} className="block rounded-2xl">
            <StatCard label={s.label} value={s.value} icon={s.icon} className="h-full" />
          </Link>
        ))}
      </Stagger>

      <Panel
        title="Recent orders"
        actions={
          <Button asChild variant="link">
            <Link href="/account/orders">View all</Link>
          </Button>
        }
      >
        <QueryView query={orders}>
          {(list) =>
            list.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No orders yet"
                description="Your orders will appear here after checkout."
              />
            ) : (
              <div className="space-y-3">
                {list.slice(0, 3).map((o) => (
                  <OrderRow key={o.orderId} order={o} />
                ))}
              </div>
            )
          }
        </QueryView>
      </Panel>

      <RecentlyViewedSection />
    </div>
  );
}
