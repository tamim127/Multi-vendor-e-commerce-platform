'use client';

import * as React from 'react';
import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { BrandMark } from '@/components/brand/brand-mark';
import { MobileDrawer } from '@/components/layout/header/mobile-drawer';
import { CartAction } from '@/components/layout/header/header-actions';
import { SearchBar } from '@/components/layout/header/search-bar';
import { useSafeRouter, useSafeSearchParams } from '@/lib/navigation/safe-navigation';
import { useCart } from '@/features/cart';

export interface MobileHeaderProps {
  className?: string;
}

export function MobileHeader({ className }: MobileHeaderProps): React.JSX.Element {
  const router = useSafeRouter();
  const searchParams = useSafeSearchParams();
  const currentQuery = searchParams?.get('q') ?? '';
  const [searchOpen, setSearchOpen] = React.useState(false);
  const { itemCount, openDrawer } = useCart();

  const handleSearchSubmit = (submitted: string): void => {
    setSearchOpen(false);
    const target = submitted.trim()
      ? `/products?q=${encodeURIComponent(submitted.trim())}`
      : '/products';
    if (router) router.push(target);
    else window.location.assign(target);
  };

  return (
    <div className={cn('glass flex w-full flex-col border-b border-border-subtle lg:hidden', className)}>
      <div className="flex h-14 items-center justify-between gap-2 px-2">
        <div className="flex items-center gap-1">
          <MobileDrawer />
          <BrandMark />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            aria-label={searchOpen ? 'Close mobile search' : 'Open mobile search'}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full text-fg-secondary transition-colors hover:bg-surface-muted"
          >
            {searchOpen ? <X className="size-5" /> : <Search className="size-5" />}
          </button>
          <CartAction
            compact
            itemCount={itemCount}
            onClick={(e) => {
              e.preventDefault();
              openDrawer();
            }}
          />
        </div>
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="px-3 pb-3"
          >
            <SearchBar
              compact
              suggestions
              autoFocus
              initialQuery={currentQuery}
              onSearchSubmit={handleSearchSubmit}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
