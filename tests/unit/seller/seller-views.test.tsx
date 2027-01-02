/**
 * SELLER CONSOLE — views read `/api/seller/*` for the signed-in store.
 */

import * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { I18nProvider } from '@/lib/i18n';
import { AuthProvider } from '@/features/auth';
import { DEMO_CUSTOMER } from '@/domains/customer/fixtures/customer.fixture';
import {
  SellerDashboardView,
  SellerInventoryView,
  SellerOrdersView,
  SellerStoreView,
} from '@/features/seller';
import { mockApi } from '../api-mock';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/seller',
  useSearchParams: () => new URLSearchParams(),
}));

const money = { amountMinor: 0, currency: 'USD' };

beforeEach(() => {
  mockApi({
    '/api/customer/addresses': [],
    '/api/seller/profile': {
      id: 's1',
      name: 'Acme Store',
      slug: 'acme',
      status: 'approved',
      tagline: '',
      description: 'A store',
      memberships: [{ sellerId: 's1', sellerName: 'Acme Store', sellerSlug: 'acme', sellerStatus: 'approved', role: 'owner' }],
    },
    '/api/seller/products': [],
    '/api/seller/orders': [],
    '/api/seller/dashboard': {
      store: { name: 'Acme Store', status: 'approved' },
      last30Days: {
        revenue: money,
        totalOrders: 0,
        pendingFulfillment: 0,
        fulfilledPackages: 0,
        activeListings: 0,
        lowStockCount: 0,
        buyBoxWins: 0,
        dailyTrends: [],
      },
      estimatedCommission: money,
      commissionBps: 1200,
      awaitingShipment: 0,
      recentOrders: [],
      lowStock: [],
    },
    '/api/seller/analytics': {
      totalRevenue: money,
      estimatedCommission: money,
      commissionRate: 0.12,
      paidPackages: 0,
      pendingPackages: 0,
      activeListings: 0,
      lowStockCount: 0,
      salesTrend: [],
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderView(ui: React.ReactElement) {
  return render(
    <I18nProvider defaultLocale="en">
      <AuthProvider
        initialCustomer={{ ...DEMO_CUSTOMER, role: 'seller', sellerMemberships: [{ sellerId: 's1', sellerName: 'Acme Store', sellerSlug: 'acme', sellerStatus: 'approved', role: 'owner' }] } as never}
      >
        {ui}
      </AuthProvider>
    </I18nProvider>
  );
}

describe('Seller console views', () => {
  it('shows revenue and the sales trend', async () => {
    renderView(<SellerDashboardView />);
    expect(await screen.findByText(/Sales trend/i)).toBeDefined();
    expect(screen.getByText(/Revenue, 30 days/i)).toBeDefined();
  });

  it('fills store settings', async () => {
    renderView(<SellerStoreView />);
    expect(await screen.findByDisplayValue('Acme Store')).toBeDefined();
    expect(screen.getByText(/Storefront branding and identity/i)).toBeDefined();
  });

  it('offers inventory search', async () => {
    renderView(<SellerInventoryView />);
    expect(await screen.findByPlaceholderText(/Search/i)).toBeDefined();
  });

  it('offers order search', async () => {
    renderView(<SellerOrdersView />);
    expect(await screen.findByPlaceholderText(/Search/i)).toBeDefined();
  });
});
