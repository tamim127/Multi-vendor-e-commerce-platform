import type { Money } from '@/domains/catalog/types/pricing';

export interface SellerPackage {
  packageId: string;
  orderId: string;
  packageNumber: string;
  status: string;
  paymentStatus: string;
  fulfillable: boolean;
  carrier?: string;
  trackingNumber?: string;
  customer: { name: string; city: string; country: string };
  subtotal: Money;
  grandTotal: Money;
  items: Array<{ id: string; sku: string; title: string; quantity: number; unitPrice: Money; lineTotal: Money }>;
  createdAt: string;
}

export interface SellerPackageDetail extends SellerPackage {
  deliveryMethod?: string;
  shippingAddress: Record<string, string> | null;
  history: Array<{ from: string; to: string; at: string }>;
}

export interface SellerAnalytics {
  revenue: Money;
  totalOrders: number;
  pendingFulfillment: number;
  fulfilledPackages: number;
  activeListings: number;
  lowStockCount: number;
  buyBoxWins: number;
  dailyTrends: Array<{ date: string; revenueMinor: number; ordersCount: number }>;
}

export interface SellerListing {
  offerId: string;
  productId: string;
  sku: string;
  title: string;
  slug: string;
  thumbnail: string;
  price: Money;
  compareAtPrice?: Money;
  inventory: { quantityAvailable: number; physicalStock: number; reservedStock: number };
  moderationStatus: string;
  updatedAt: string;
}
