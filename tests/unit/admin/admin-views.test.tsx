/**
 * ADMIN CONSOLE — views read `/api/admin/*`.
 */

import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { I18nProvider } from '@/lib/i18n';
import { AuthProvider } from '@/features/auth';
import { DEMO_CUSTOMER } from '@/domains/customer/fixtures/customer.fixture';
import {
  AdminCouponsView,
  AdminDashboardView,
  AdminGuard,
  AdminOrderDetailView,
  AdminSellersView,
  AdminSettingsView,
} from '@/features/admin';
import { mockApi } from '../api-mock';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/admin',
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderView = (ui: React.ReactElement) => render(<I18nProvider defaultLocale="en">{ui}</I18nProvider>);

const money = { amountMinor: 123400, currency: 'USD' };

describe('Admin console views', () => {
  it('shows marketplace figures and audit events from the API', async () => {
    mockApi({
      '/api/admin/metrics': {
        kpis: { totalGmv: money, totalOrders: 3, pendingOrders: 1, totalCustomers: 2, totalSellers: 1, activeProducts: 5, pendingRefunds: 0 },
        revenueTrend: [],
        topSellers: [],
        topProducts: [],
        systemHealth: { databaseStatus: 'healthy', databaseLatencyMs: 2, paymentGatewayStatus: 'not_configured' },
      },
      '/api/admin/audit-logs': [],
    });
    renderView(<AdminDashboardView />);
    expect(await screen.findByText(/Gross merchandise value/i)).toBeDefined();
    expect(screen.getByText(/Recent audit log events/i)).toBeDefined();
    expect(screen.getByText(/Administrative shortcuts/i)).toBeDefined();
  });

  it('lists sellers with the decisions open to each', async () => {
    mockApi({
      '/api/admin/sellers': [
        { id: 's1', name: 'Acme Store', slug: 'acme', email: 'a@example.test', status: 'pending_review', activeProductsCount: 0, joinedAt: '2026-01-01' },
      ],
    });
    renderView(<AdminSellersView />);
    expect(await screen.findByText('Acme Store')).toBeDefined();
    expect(screen.getByPlaceholderText(/Search sellers by store/i)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDefined();
  });

  it('offers coupon creation and reports an empty list', async () => {
    mockApi({ '/api/admin/coupons': [] });
    renderView(<AdminCouponsView />);
    expect(await screen.findByText(/No coupons yet/i)).toBeDefined();
    expect(screen.getByRole('button', { name: /New coupon/i })).toBeDefined();
  });

  it('fills the settings form from the stored settings', async () => {
    mockApi({
      '/api/admin/settings': {
        marketplace_name: 'Aureon',
        support_email: 'help@example.test',
        default_currency: 'USD',
        platform_commission_bps: 1200,
        maintenance_mode: false,
        allow_seller_registrations: true,
        require_product_moderation: true,
      },
    });
    renderView(<AdminSettingsView />);
    expect(await screen.findByDisplayValue('Aureon')).toBeDefined();
    expect(screen.getByDisplayValue('12')).toBeDefined();
  });

  it('says not found for an unknown order instead of showing another one', async () => {
    mockApi({});
    renderView(<AdminOrderDetailView orderId="nope" />);
    expect(await screen.findByText(/Order not found/i)).toBeDefined();
  });

  it('hides the console from a signed-in buyer', () => {
    mockApi({ '/api/customer/addresses': [] });
    renderView(
      <AuthProvider initialCustomer={DEMO_CUSTOMER}>
        <AdminGuard>
          <div data-testid="secret">secret</div>
        </AdminGuard>
      </AuthProvider>
    );
    expect(screen.queryByTestId('secret')).toBeNull();
    expect(screen.getByText(/Administrators only/i)).toBeDefined();
  });
});
