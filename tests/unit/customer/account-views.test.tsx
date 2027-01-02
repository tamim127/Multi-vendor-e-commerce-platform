/**
 * ==============================================================================
 * CUSTOMER DOMAIN — ACCOUNT VIEWS UNIT TESTS
 * ==============================================================================
 */

import * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { mockApi } from '../api-mock';
import { I18nProvider } from '@/lib/i18n';
import { AuthProvider } from '@/features/auth';
import { WishlistProvider } from '@/features/wishlist';
import { RecentlyViewedProvider } from '@/features/recently-viewed';
import { DEMO_CUSTOMER } from '@/domains/customer/fixtures/customer.fixture';
import {
  AccountDashboardView,
  ProfilePageView,
  AddressesPageView,
  OrdersPageView,
  SettingsPageView,
} from '@/features/account';

const money = { amountMinor: 5000, currency: 'USD' };

beforeEach(() => {
  mockApi({
    '/api/customer/addresses': [
      {
        id: 'addr-1',
        fullName: 'Sarah Jenkins',
        streetAddress: '742 Evergreen Terrace',
        city: 'Austin',
        stateProvince: 'TX',
        postalCode: '78701',
        countryCode: 'US',
        phoneNumber: '+1 512-555-0199',
        isDefaultShipping: true,
        isDefaultBilling: true,
      },
    ],
    '/api/orders': [
      {
        orderId: 'ORD-2026-981245',
        status: 'delivered',
        paymentStatus: 'paid',
        fulfillmentStatus: 'delivered',
        grandTotal: money,
        createdAt: '2026-03-01T10:00:00Z',
        itemCount: 0,
        vendorPackages: [],
      },
    ],
    '/api/returns': [],
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/account',
  useSearchParams: () => new URLSearchParams(),
}));

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <I18nProvider defaultLocale="en">
      <AuthProvider initialCustomer={DEMO_CUSTOMER}>
        <WishlistProvider>
          <RecentlyViewedProvider>{ui}</RecentlyViewedProvider>
        </WishlistProvider>
      </AuthProvider>
    </I18nProvider>
  );
}

describe('Account Feature — Dashboard View', () => {
  it('renders customer greeting and stat counters', () => {
    renderWithProviders(<AccountDashboardView />);
    expect(screen.getByRole('heading', { level: 2, name: /Welcome back/i })).toBeDefined();
    expect(screen.getByText('sarah.jenkins@example.com')).toBeDefined();
  });
});

describe('Account Feature — Profile View', () => {
  it('renders prefilled customer profile fields and email verification badge', () => {
    renderWithProviders(<ProfilePageView />);
    const firstNameInput = screen.getByDisplayValue('Sarah') as HTMLInputElement;
    expect(firstNameInput).toBeDefined();

    const lastNameInput = screen.getByDisplayValue('Jenkins') as HTMLInputElement;
    expect(lastNameInput).toBeDefined();

    expect(screen.getAllByText(/Verified/i).length).toBeGreaterThan(0);
  });
});

describe('Account Feature — Addresses View', () => {
  it('renders default shipping and billing address badges', async () => {
    renderWithProviders(<AddressesPageView />);
    expect(await screen.findByText(/742 Evergreen Terrace/i)).toBeDefined();
    expect(screen.getAllByText(/Default Shipping/i).length).toBeGreaterThan(0);
  });
});

describe('Account Feature — Orders View', () => {
  it('renders order history from the API', async () => {
    renderWithProviders(<OrdersPageView />);
    expect(await screen.findByText(/ORD-2026-981245/i)).toBeDefined();
  });
});

describe('Account Feature — Settings View', () => {
  it('renders notification toggles and password change', () => {
    renderWithProviders(<SettingsPageView />);
    expect(screen.getByText(/Order status updates via email/i)).toBeDefined();
    expect(screen.getByLabelText(/Current password/i)).toBeDefined();
  });
});
