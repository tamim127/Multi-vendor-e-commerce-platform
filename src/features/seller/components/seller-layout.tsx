'use client';

import * as React from 'react';
import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  Package,
  Settings,
  Sparkles,
  Truck,
} from 'lucide-react';
import { ConsoleShell } from '@/features/console/console-shell';
import { Notice, SelectField } from '@/features/console/ui';
import { useActiveStore } from '../context/active-store';
import { SellerGuard } from './seller-guard';

const NAV = [
  { label: 'Dashboard', href: '/seller', icon: LayoutDashboard },
  { label: 'Listings', href: '/seller/products', icon: Package },
  { label: 'Inventory', href: '/seller/inventory', icon: Boxes },
  { label: 'Orders', href: '/seller/orders', icon: Truck },
  { label: 'Analytics', href: '/seller/analytics', icon: BarChart3 },
  { label: 'AI studio', href: '/seller/ai', icon: Sparkles },
  { label: 'Store settings', href: '/seller/store', icon: Settings },
];

export interface SellerLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export function SellerLayout({ children, title, subtitle }: SellerLayoutProps): React.JSX.Element {
  return (
    <SellerGuard>
      <Shell title={title} subtitle={subtitle}>
        {children}
      </Shell>
    </SellerGuard>
  );
}

function Shell({ children, title, subtitle }: SellerLayoutProps): React.JSX.Element {
  const { store, memberships, approved, select } = useActiveStore();
  return (
    <ConsoleShell
      area="Seller console"
      nav={NAV}
      title={title ?? store?.sellerName ?? 'Seller console'}
      subtitle={subtitle}
      sidebarHeader={
        memberships.length > 1 ? (
          <SelectField
            label="Store"
            value={store?.sellerId ?? ''}
            onChange={select}
            options={memberships.map((m) => ({ value: m.sellerId, label: m.sellerName }))}
          />
        ) : undefined
      }
    >
      {!approved && (
        <Notice tone="warning">
          Your store is waiting for review. You can edit your store profile, but listings, stock and
          orders open after approval.
        </Notice>
      )}
      {children}
    </ConsoleShell>
  );
}
