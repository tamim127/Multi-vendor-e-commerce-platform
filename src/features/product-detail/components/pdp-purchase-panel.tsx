/**
 * ==============================================================================
 * PRODUCT DETAIL PAGE — PURCHASE PANEL COMPONENT
 * ==============================================================================
 * Customer purchasing intent hub with bounded quantity control, multi-vendor
 * seller attribution, and non-persistent Phase 3 integration boundary.
 */

'use client';

import * as React from 'react';
import { ShoppingCart, Zap } from 'lucide-react';
import { formatMoneyMinor, multiplyMoney } from '@/domains/catalog/utils/money';
import type { SellerOffer } from '@/domains/catalog/types/seller-offer';
import type { Product } from '@/domains/catalog/types/product';
import type { ProductVariant } from '@/domains/catalog/types/variant';
import { QuantityControl } from '@/components/ui/quantity-control/quantity-control';
import { Button } from '@/components/ui/button/button';
import { useI18n } from '@/lib/i18n';
import type { PdpPurchaseIntentPayload } from '../types';

export interface PdpPurchasePanelProps {
  product: Product;
  selectedVariant?: ProductVariant | null;
  selectedOffer?: SellerOffer | null;
  quantity: number;
  maxQuantity: number;
  isQuantityBoundedByDemo: boolean;
  canPurchase: boolean;
  onSetQuantity: (qty: number) => void;
  onPurchaseIntent?: (payload: PdpPurchaseIntentPayload) => void;
  /** Called after the item is added, to go straight to checkout. */
  onBuyNow?: () => void;
}

export function PdpPurchasePanel({
  product,
  selectedVariant,
  selectedOffer,
  quantity,
  maxQuantity,
  isQuantityBoundedByDemo,
  canPurchase,
  onSetQuantity,
  onPurchaseIntent,
  onBuyNow,
}: PdpPurchasePanelProps): React.JSX.Element {
  const { t, locale } = useI18n();
  const formatLocale = locale === 'en' ? 'en-US' : locale;

    const handleAction = (): void => {
    if (!canPurchase || !selectedOffer) return;

    const payload: PdpPurchaseIntentPayload = {
      productId: product.id,
      variantId: selectedVariant?.id,
      offerId: selectedOffer.offerId,
      sellerId: selectedOffer.sellerId,
      quantity,
      price: selectedOffer.price,
      timestamp: new Date().toISOString(),
    };

    onPurchaseIntent?.(payload);
  };

  const sellerName = selectedOffer?.seller.name ?? '–';
  const fulfillmentName =
    selectedOffer?.fulfillmentType === 'marketplace_fulfilled'
      ? 'Marketplace fulfilment'
      : sellerName;

  const totalPrice = selectedOffer ? multiplyMoney(selectedOffer.price, quantity) : null;

  return (
    <>
      <div className="flex flex-col gap-4 rounded-xl border border-border-default bg-surface p-4 sm:p-5 shadow-xs">
        {/* Merchant & Fulfillment attribution */}
        {selectedOffer && (
          <div className="flex flex-col gap-1.5 pb-3 border-b border-border-subtle text-xs">
            <div className="flex justify-between">
              <span className="text-fg-muted">{t('pdp.soldBy')}</span>
              <span className="font-semibold text-fg-primary">{sellerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-fg-muted">{t('pdp.shipsFrom')}</span>
              <span className="font-medium text-fg-primary">{fulfillmentName}</span>
            </div>
          </div>
        )}

        {/* Quantity Stepper */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-fg-primary">{t('pdp.quantity')}</span>
            {canPurchase &&
              typeof selectedOffer?.inventory.quantityAvailable === 'number' &&
              selectedOffer.inventory.quantityAvailable > 0 && (
                <span className="text-fg-subtle">
                  Max: {selectedOffer.inventory.quantityAvailable}
                </span>
              )}
          </div>

          <div className="flex items-center gap-3">
            <QuantityControl
              value={canPurchase ? quantity : 0}
              onChange={onSetQuantity}
              min={canPurchase ? 1 : 0}
              max={canPurchase ? maxQuantity : 0}
              disabled={!canPurchase}
            />

            {canPurchase && totalPrice && quantity > 0 && (
              <span className="text-xs font-semibold text-fg-muted tabular-nums">
                Total: {formatMoneyMinor(totalPrice, { locale: formatLocale })}
              </span>
            )}
          </div>

          {isQuantityBoundedByDemo && (
            <span className="text-2xs text-fg-subtle">
              {selectedOffer?.inventory.state === 'backorder'
                ? t('pdp.backorderDemoLimit')
                : t('pdp.quantityDemoBound')}
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 pt-2">
          <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={!canPurchase}
            onClick={handleAction}
            className="w-full font-bold cursor-pointer"
          >
            <ShoppingCart className="size-4" />
            <span>{t('pdp.addToCart')}</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={!canPurchase}
            onClick={() => {
              handleAction();
              onBuyNow?.();
            }}
            className="w-full font-bold cursor-pointer"
          >
            <Zap className="size-4" />
            <span>{t('pdp.buyNow')}</span>
          </Button>
        </div>
      </div>
    </>
  );
}
