/**
 * Full seed catalog (core demo records plus the 1,000 generated ones).
 * SERVER AND TESTS ONLY: importing this from client code ships ~6 MB to the browser.
 * Client code must use './products.core.fixture' or the catalog API.
 */
import type { Product } from '../types/product';
import { CORE_PRODUCTS } from './products.core.fixture';
import { CATALOG_PRODUCTS_1000 } from '@/server/catalog/products-1000';

const coreProductIds = new Set(CORE_PRODUCTS.map((p) => p.id));
const coreProductSlugs = new Set(CORE_PRODUCTS.map((p) => p.slug));

export const MOCK_PRODUCTS: Product[] = [
  ...CORE_PRODUCTS,
  ...CATALOG_PRODUCTS_1000.filter(
    (p) => !coreProductIds.has(p.id) && !coreProductSlugs.has(p.slug)
  ),
];
