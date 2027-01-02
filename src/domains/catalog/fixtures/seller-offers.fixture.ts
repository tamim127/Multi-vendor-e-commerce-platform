/**
 * Full seed catalog (core demo records plus the 1,000 generated ones).
 * SERVER AND TESTS ONLY: importing this from client code ships ~6 MB to the browser.
 * Client code must use './seller-offers.core.fixture' or the catalog API.
 */
import type { SellerOffer } from '../types/seller-offer';
import { CORE_OFFERS } from './seller-offers.core.fixture';
import { CATALOG_OFFERS_1000 } from '@/server/catalog/products-1000';

const coreOfferIds = new Set(CORE_OFFERS.map((o) => o.offerId));

export const MOCK_SELLER_OFFERS: SellerOffer[] = [
  ...CORE_OFFERS,
  ...CATALOG_OFFERS_1000.filter((o) => !coreOfferIds.has(o.offerId)),
];
