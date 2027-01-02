'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, Search, Heart, ShoppingBag, User } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { mobileBottomNavItems } from '@/config/navigation';
import type { MobileBottomNavItem } from '@/types/navigation';
import { useCart } from '@/features/cart';
import { useWishlist } from '@/features/wishlist';

const navIcons: Record<MobileBottomNavItem['icon'], React.ComponentType<{ className?: string }>> = {
  home: Home,
  categories: LayoutGrid,
  search: Search,
  wishlist: Heart,
  cart: ShoppingBag,
  account: User,
};

export interface MobileBottomNavProps {
  items?: MobileBottomNavItem[];
  className?: string;
}

export function MobileBottomNav({
  items = mobileBottomNavItems,
  className,
}: MobileBottomNavProps): React.JSX.Element {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { itemCount: wishlistCount } = useWishlist();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={cn(
        'glass fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 lg:hidden',
        className
      )}
    >
      <div className="flex w-full items-center justify-around">
        {items.map((item) => {
          const Icon = navIcons[item.icon];
          const isActive = pathname === item.href;
          const badge =
            item.id === 'cart' ? itemCount : item.id === 'wishlist' ? wishlistCount : item.badgeCount;

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[48px] flex-1 select-none flex-col items-center justify-center rounded-xl px-1 py-1 transition-all active:scale-90',
                isActive ? 'text-primary' : 'text-fg-muted'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-active"
                  className="absolute inset-x-2 inset-y-0 -z-10 rounded-xl bg-accent/15"
                  aria-hidden="true"
                />
              )}
              <span className="relative flex size-6 items-center justify-center">
                <Icon className="size-5" />
                {badge !== undefined && badge > 0 && (
                  <span className="absolute -end-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold tabular-nums text-accent-foreground">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
