import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { AccountLayout, ReturnsPageView } from '@/features/account';

export const metadata: Metadata = {
  title: 'Returns and Refunds | Aureon Marketplace',
  description: 'Track your return requests and refunds.',
};

export default function ReturnsPage(): React.JSX.Element {
  return (
    <AppShell>
      <AccountLayout>
        <ReturnsPageView />
      </AccountLayout>
    </AppShell>
  );
}
