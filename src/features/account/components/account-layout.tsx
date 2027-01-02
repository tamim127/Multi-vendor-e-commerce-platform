'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Settings,
  User,
} from 'lucide-react';
import { useAuth, AuthGuard } from '@/features/auth';
import { useI18n } from '@/lib/i18n';
import { Container } from '@/components/layout/container/container';
import { PageHeader } from '@/components/ui/page/page';
import { cn } from '@/lib/utils';

export interface AccountLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export function AccountLayout({ children, title, subtitle }: AccountLayoutProps): React.JSX.Element {
  const { customer, logout } = useAuth();
  const { t } = useI18n();
  const pathname = usePathname() ?? '/account';

  const navItems = [
    { label: t('account.dashboard'), href: '/account', icon: LayoutDashboard },
    { label: t('account.orders'), href: '/account/orders', icon: Package },
    { label: 'Returns and refunds', href: '/account/returns', icon: RotateCcw },
    { label: t('account.wishlist'), href: '/account/wishlist', icon: Heart },
    { label: t('account.addresses'), href: '/account/addresses', icon: MapPin },
    { label: t('account.profile'), href: '/account/profile', icon: User },
    { label: t('account.settings'), href: '/account/settings', icon: Settings },
  ];
  const isActive = (href: string) =>
    href === '/account' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const current = navItems.find((item) => isActive(item.href)) ?? navItems[0]!;

  return (
    <AuthGuard>
      <div className="py-6 md:py-10">
        <Container size="standard">
          <PageHeader
            eyebrow={customer ? `${customer.firstName} ${customer.lastName}` : t('account.title')}
            title={title || (current.href === '/account' ? t('account.title') : current.label)}
            description={subtitle}
          />
          <div className="grid items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <nav
              aria-label="Account navigation"
              data-lenis-prevent=""
              className="surface-card flex min-w-0 gap-1 overflow-x-auto p-2 lg:sticky lg:top-28 lg:flex-col"
            >
              {navItems.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 shrink-0 items-center gap-3 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors',
                    isActive(href)
                      ? 'bg-accent text-accent-foreground'
                      : 'text-fg-secondary hover:bg-surface-muted hover:text-fg-primary'
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => void logout()}
                className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-full px-4 text-sm font-medium whitespace-nowrap text-destructive transition-colors hover:bg-destructive/10 lg:mt-2"
              >
                <LogOut className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                {t('auth.logout')}
              </button>
            </nav>
            <div className="min-w-0 space-y-6">{children}</div>
          </div>
        </Container>
      </div>
    </AuthGuard>
  );
}
