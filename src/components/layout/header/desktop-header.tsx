'use client';

import * as React from 'react';
import Link from 'next/link';
import { Sun, Moon, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/container/container';
import { BrandMark } from '@/components/brand/brand-mark';
import { SearchBar } from '@/components/layout/header/search-bar';
import {
  AccountAction,
  WishlistAction,
  CartAction,
  SellerAction,
} from '@/components/layout/header/header-actions';
import { MegaNavBar } from '@/components/layout/header/mega-nav-bar';
import { LanguageSelector } from '@/components/layout/header/language-selector';
import { topUtilityLinks } from '@/config/navigation';
import { useSafeRouter, useSafeSearchParams } from '@/lib/navigation/safe-navigation';
import { useTheme } from '@/lib/theme/theme-context';
import { useCart } from '@/features/cart';
import { useAuth } from '@/features/auth';
import { useWishlist } from '@/features/wishlist';
import { formatMoneyMinor } from '@/domains/catalog/utils/money';

export interface DesktopHeaderProps {
  className?: string;
}

/** Utility strip (scrolls away), brand/search row, category row. */
export function DesktopHeader({ className }: DesktopHeaderProps): React.JSX.Element {
  const router = useSafeRouter();
  const searchParams = useSafeSearchParams();
  const currentQuery = searchParams?.get('q') ?? '';
  const { resolvedTheme, toggleTheme } = useTheme();
  const { itemCount, subtotal, openDrawer } = useCart();
  const { customer } = useAuth();
  const { itemCount: wishlistCount } = useWishlist();

  const handleSearchSubmit = (submitted: string): void => {
    const target = submitted.trim()
      ? `/products?q=${encodeURIComponent(submitted.trim())}`
      : '/products';
    if (router) router.push(target);
    else window.location.assign(target);
  };

  return (
    <div className={cn('hidden w-full flex-col border-b border-border-subtle lg:flex', className)}>
      <div className="dark h-9 bg-canvas text-xs text-fg-secondary">
        <Container size="standard" className="flex h-full items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 font-medium text-fg-primary">
              <Zap className="size-3.5 fill-accent text-accent" aria-hidden="true" />
              Global Multi-Vendor Trade Platform
            </span>
            {topUtilityLinks.map((link) => (
              <Link key={link.id} href={link.href} className="transition-colors hover:text-accent">
                {link.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <LanguageSelector />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Toggle color theme. Current theme is ${resolvedTheme}`}
              className="flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 font-medium transition-colors hover:text-accent"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="size-3.5 text-accent" />
              ) : (
                <Moon className="size-3.5 text-accent" />
              )}
              <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </Container>
      </div>

      <div className="glass">
        <Container size="standard" className="flex h-[4.5rem] items-center justify-between gap-8">
          <BrandMark />
          <div className="flex max-w-2xl flex-1 justify-center">
            <SearchBar suggestions initialQuery={currentQuery} onSearchSubmit={handleSearchSubmit} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <SellerAction />
            <AccountAction userName={customer?.firstName} />
            <WishlistAction count={wishlistCount} />
            <CartAction
              itemCount={itemCount}
              subtotal={itemCount > 0 ? formatMoneyMinor(subtotal) : undefined}
              onClick={(e) => {
                e.preventDefault();
                openDrawer();
              }}
            />
          </div>
        </Container>
        <MegaNavBar />
      </div>
    </div>
  );
}
