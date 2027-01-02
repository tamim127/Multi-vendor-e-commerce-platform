/**
 * ==============================================================================
 * WISHLIST FEATURE — WISHLIST PAGE VIEW
 * ==============================================================================
 * Renders user wishlisted items with responsive ProductCard grid,
 * Add to Cart quick actions, and graceful empty state.
 */

'use client';

import * as React from 'react';
import Link from 'next/link';
import { useWishlist } from '../context/wishlist-context';
import { useI18n } from '@/lib/i18n';
import { Heart, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/page/page';
import { Button } from '@/components/ui/button/button';
import { ProductCard } from '@/components/product-card';
import { useAddProductToCart } from '@/features/cart/lib/use-add-product';

export function WishlistPageView(): React.JSX.Element {
  const { items, removeFromWishlist, clearWishlist } = useWishlist();
  const addToCart = useAddProductToCart();
  const { t } = useI18n();

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeader
        title={t('wishlist.title')}
        description="Products you have saved for later purchase or price monitoring."
        actions={
          items.length > 0 ? (
            <Button
              type="button"
              variant="tertiary"
              size="sm"
              onClick={clearWishlist}
              className="text-destructive font-semibold flex items-center gap-1.5"
            >
              <Trash2 className="size-3.5" />
              <span>Clear Wishlist</span>
            </Button>
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-default bg-surface p-12 text-center space-y-3">
          <div className="flex size-14 items-center justify-center rounded-full bg-surface-muted text-fg-muted mx-auto">
            <Heart className="size-6 text-fg-muted" />
          </div>
          <h2 className="text-base font-bold text-fg-primary">{t('wishlist.empty')}</h2>
          <p className="text-xs text-fg-muted max-w-sm mx-auto">{t('wishlist.emptyDesc')}</p>
          <Button asChild variant="primary" size="sm" className="mt-2 font-semibold">
            <Link href="/products">{t('wishlist.exploreProducts')}</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {items.map((item) => {
            const product = item.productSnapshot;
            if (!product) return null;

            return (
              <ProductCard
                key={item.productId}
                product={product}
                variant="standard"
                showWishlist
                isWishlisted={true}
                onWishlistToggle={() => removeFromWishlist(product.id)}
                showQuickAction
                quickActionLabel={t('cart.addToCart')}
                onQuickAction={addToCart}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
