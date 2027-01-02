import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { LoginPageView } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Sign In | Aureon Marketplace',
  description: 'Sign in to your orders, addresses and wishlist.',
};

export default function AccountLoginPage(): React.JSX.Element {
  return (
    <AppShell hideBottomNav>
      <React.Suspense fallback={<div className="min-h-[60vh]" />}>
        <LoginPageView />
      </React.Suspense>
    </AppShell>
  );
}
