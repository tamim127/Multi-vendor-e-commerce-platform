import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { VerifyEmailView } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Verify Email | Aureon Marketplace',
  description: 'Verify your email address.',
};

export default function VerifyEmailPage(): React.JSX.Element {
  return (
    <AppShell hideBottomNav>
      <React.Suspense fallback={<div className="min-h-[60vh]" />}>
        <VerifyEmailView />
      </React.Suspense>
    </AppShell>
  );
}
