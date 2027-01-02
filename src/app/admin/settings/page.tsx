import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminSettingsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Settings | Aureon Admin',
  description: 'Platform-wide rules.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Settings" subtitle="Platform-wide rules.">
      <AdminSettingsView />
    </AdminLayout>
  );
}
