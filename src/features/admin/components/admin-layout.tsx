'use client';

import * as React from 'react';
import {
  BarChart3,
  Bell,
  FolderTree,
  Inbox,
  LayoutDashboard,
  Megaphone,
  Package,
  RotateCcw,
  ScrollText,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import { ConsoleShell } from '@/features/console/console-shell';
import { AdminGuard } from './admin-guard';

const NAV = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Categories', href: '/admin/categories', icon: FolderTree },
  { label: 'Sellers', href: '/admin/sellers', icon: Store },
  { label: 'Customers', href: '/admin/customers', icon: Users },
  { label: 'Returns', href: '/admin/returns', icon: RotateCcw },
  { label: 'Refunds', href: '/admin/refunds', icon: Wallet },
  { label: 'Reviews', href: '/admin/reviews', icon: Star },
  { label: 'Coupons', href: '/admin/coupons', icon: Ticket },
  { label: 'Promotions', href: '/admin/promotions', icon: Megaphone },
  { label: 'Inbox', href: '/admin/inbox', icon: Inbox },
  { label: 'Notifications', href: '/admin/notifications', icon: Bell },
  { label: 'Audit logs', href: '/admin/audit-logs', icon: ScrollText },
  { label: 'AI copilot', href: '/admin/ai', icon: Sparkles },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
];

export interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export function AdminLayout({ children, title, subtitle }: AdminLayoutProps): React.JSX.Element {
  return (
    <AdminGuard>
      <ConsoleShell area="Admin console" nav={NAV} title={title} subtitle={subtitle}>
        {children}
      </ConsoleShell>
    </AdminGuard>
  );
}
