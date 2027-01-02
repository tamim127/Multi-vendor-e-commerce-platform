'use client';

import * as React from 'react';
import { CORE_OFFERS } from '@/domains/catalog/fixtures/seller-offers.core.fixture';
import type { Product } from '@/domains/catalog/types/product';
import type { SellerOffer } from '@/domains/catalog/types/seller-offer';
import { toast } from '@/components/ui/toast/toast-store';
import { useCart } from '../context/cart-context';

const pickOffer = (offers: SellerOffer[]): SellerOffer | undefined =>
  offers.find((o) => o.isBuyBoxWinner) ?? offers[0];

/**
 * Adds a product's buy-box offer to the cart from a listing card.
 * The small demo set resolves instantly; everything else asks the catalog API,
 * so the offer id is always a real one.
 */
export function useAddProductToCart(): (product: Product) => void {
  const { addItem } = useCart();

  return React.useCallback(
    (product: Product): void => {
      const add = (offer: SellerOffer): void => {
        addItem({
          productId: product.id,
          slug: product.slug,
          title: product.title,
          imageUrl: product.media[0]?.url,
          offerId: offer.offerId,
          sellerId: offer.sellerId,
          sellerName: offer.seller.name,
          sellerSlug: offer.seller.slug,
          isSellerVerified: offer.seller.isVerified,
          unitPrice: offer.price,
          quantity: 1,
          shippingEstimate: offer.shippingEstimate,
        });
      };

      const local = pickOffer(CORE_OFFERS.filter((o) => o.productId === product.id));
      if (local) {
        add(local);
        return;
      }

      void (async () => {
        try {
          const res = await fetch(`/api/catalog/products/${encodeURIComponent(product.id)}`);
          const json = res.ok ? await res.json() : null;
          const offer = pickOffer(json?.data?.offers ?? []);
          if (offer) add(offer);
          else toast({ variant: 'warning', title: 'No seller is offering this right now' });
        } catch {
          toast({ variant: 'error', title: 'Could not add to cart', description: 'Please try again.' });
        }
      })();
    },
    [addItem]
  );
}
