import * as React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/shell/app-shell';
import { ResetPasswordView } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Reset Password | Aureon Marketplace',
  description: 'Choose a new password.',
};

export default function ResetPasswordPage(): React.JSX.Element {
  return (
    <AppShell hideBottomNav>
      <React.Suspense fallback={<div className="min-h-[60vh]" />}>
        <ResetPasswordView />
      </React.Suspense>
    </AppShell>
  );
}
