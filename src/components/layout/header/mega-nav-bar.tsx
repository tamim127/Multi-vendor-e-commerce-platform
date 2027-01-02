'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import type { TranslationKey } from '@/lib/i18n/translations/keys';
import { Container } from '@/components/layout/container/container';
import { MegaMenu } from '@/components/layout/header/mega-menu';
import { defaultMegaMenuCategories, primaryNavigationLinks } from '@/config/navigation';

const LABEL_KEYS: Record<string, TranslationKey> = {
  deals: 'header.deals',
  trending: 'header.trending',
  'new-arrivals': 'header.newArrivals',
  brands: 'header.brands',
  stores: 'header.stores',
};

const linkClass =
  'relative whitespace-nowrap py-3.5 text-xs font-semibold transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-accent after:transition-transform after:duration-300 hover:after:scale-x-100';

/** Second header row: category flyout, discovery links, department shortcuts. */
export function MegaNavBar(): React.JSX.Element {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav aria-label="Primary" className="relative border-t border-border-subtle">
      <Container size="standard" className="flex items-center gap-6">
        <MegaMenu />
        <div className="flex items-center gap-5">
          {primaryNavigationLinks.map((item) => {
            const isActive = pathname === item.href;
            const key = LABEL_KEYS[item.id];
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  linkClass,
                  'inline-flex items-center gap-1',
                  isActive ? 'text-fg-primary after:scale-x-100' : 'text-fg-secondary hover:text-fg-primary'
                )}
              >
                {item.id === 'deals' && <Flame className="size-3.5 text-accent" aria-hidden="true" />}
                {key ? t(key) : item.label}
              </Link>
            );
          })}
        </div>
        <div className="ms-auto hidden items-center gap-5 xl:flex">
          {defaultMegaMenuCategories.map((category) => (
            <Link
              key={category.id}
              href={category.href}
              className={cn(linkClass, 'text-fg-muted hover:text-fg-primary')}
            >
              {category.label}
            </Link>
          ))}
        </div>
      </Container>
    </nav>
  );
}
