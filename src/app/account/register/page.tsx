import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { RegisterPageView } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Create Account | Aureon Marketplace',
  description: 'Create your Aureon account.',
};

export default function AccountRegisterPage(): React.JSX.Element {
  return (
    <AppShell hideBottomNav>
      <React.Suspense fallback={<div className="min-h-[60vh]" />}>
        <RegisterPageView />
      </React.Suspense>
    </AppShell>
  );
}
