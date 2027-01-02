import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ForgotPasswordView } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Forgot Password | Aureon Marketplace',
  description: 'Request password reset instructions.',
};

export default function ForgotPasswordPage(): React.JSX.Element {
  return (
    <AppShell hideBottomNav>
      <React.Suspense fallback={<div className="min-h-[60vh]" />}>
        <ForgotPasswordView />
      </React.Suspense>
    </AppShell>
  );
}
