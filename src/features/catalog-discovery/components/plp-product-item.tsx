/**
 * ==============================================================================
 * CATALOG DISCOVERY FEATURE — PLP PRODUCT ITEM ADAPTER
 * ==============================================================================
 * Thin PLP adapter delegating directly to the canonical reusable ProductCard system.
 * Retains backward-compatible component boundary without duplicate implementation.
 */

'use client';

import * as React from 'react';
import { ProductCard } from '@/components/product-card';
import type { Product } from '@/domains/catalog/types/product';
import { useWishlist } from '@/features/wishlist';
import { useAddProductToCart } from '@/features/cart/lib/use-add-product';

export interface PlpProductItemProps {
  product: Product;
}

export function PlpProductItem({ product }: PlpProductItemProps): React.JSX.Element {
  const addToCart = useAddProductToCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  return (
    <ProductCard
      product={product}
      variant="standard"
      showWishlist
      isWishlisted={isInWishlist(product.id)}
      onWishlistToggle={() => toggleWishlist(product)}
      showQuickAction
      quickActionLabel="Add to Cart"
      onQuickAction={addToCart}
    />
  );
}
