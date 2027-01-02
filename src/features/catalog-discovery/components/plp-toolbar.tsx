/**
 * ==============================================================================
 * CATALOG DISCOVERY FEATURE — PLP TOOLBAR
 * ==============================================================================
 * Results summary, deterministic sorting controls, and mobile filter trigger.
 */

'use client';

import * as React from 'react';
import { SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button/button';
import type { CatalogSortOption } from '@/domains/catalog/types/query';
import { useI18n } from '@/lib/i18n';

export interface PlpToolbarProps {
  totalCount: number;
  currentSort?: CatalogSortOption | 'trending';
  onSortChange: (sort: CatalogSortOption) => void;
  onOpenMobileFilters: () => void;
  activeFiltersCount: number;
  showTrendingSort?: boolean;
}

export function PlpToolbar({
  totalCount,
  currentSort = 'newest',
  onSortChange,
  onOpenMobileFilters,
  activeFiltersCount,
  showTrendingSort = false,
}: PlpToolbarProps): React.JSX.Element {
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-3 px-5 border border-border-default bg-surface rounded-2xl shadow-xs mb-6">
      {/* Total Results Summary */}
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-accent inline-block" />
        <span className="text-sm font-bold text-fg-primary">
          {t('plp.showingResults', { count: totalCount.toString() })}
        </span>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-3">
        {/* Mobile Filter Drawer Trigger */}
        <Button
          type="button"
          variant="tertiary"
          size="sm"
          onClick={onOpenMobileFilters}
          className="lg:hidden min-h-[44px] min-w-[44px] px-4 gap-2 rounded-full border border-border-default bg-surface-muted font-bold hover:bg-surface-muted"
          aria-label={t('plp.filters')}
        >
          <SlidersHorizontal className="size-4 text-primary" />
          <span>{t('plp.filters')}</span>
          {activeFiltersCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-accent text-accent-foreground text-xs font-black">
              {activeFiltersCount}
            </span>
          )}
        </Button>

        {/* Sort Controls */}
        <div className="flex items-center gap-2">
          <label
            htmlFor="plp-sort-select"
            className="text-xs font-bold text-fg-secondary shrink-0 hidden sm:inline flex items-center gap-1"
          >
            <ArrowUpDown className="size-3 text-fg-muted" />
            <span>{t('plp.sortBy')}:</span>
          </label>
          <select
            id="plp-sort-select"
            value={currentSort}
            onChange={(e) => onSortChange(e.target.value as CatalogSortOption)}
            className="h-10 sm:h-9 max-w-44 min-h-[44px] sm:min-h-0 rounded-full border border-border-default bg-surface-muted px-3.5 py-1 text-xs font-bold text-fg-primary focus:outline-none focus:ring-2 focus:ring-accent focus:bg-surface transition-all cursor-pointer shadow-2xs"
            aria-label={t('plp.sortBy')}
          >
            {showTrendingSort && <option value="trending">Trending</option>}
            <option value="relevance">{t('plp.sortRelevance')}</option>
            <option value="newest">{t('plp.sortNewest')}</option>
            <option value="bestselling">{t('plp.sortBestselling')}</option>
            <option value="price_asc">{t('plp.sortPriceAsc')}</option>
            <option value="price_desc">{t('plp.sortPriceDesc')}</option>
            <option value="discount_desc">{t('plp.sortDiscountDesc')}</option>
            <option value="rating_desc">{t('plp.sortRatingDesc')}</option>
          </select>
        </div>
      </div>
    </div>
  );
}
