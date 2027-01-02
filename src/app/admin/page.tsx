import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminDashboardView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Overview | Aureon Admin',
  description: 'Marketplace activity and shortcuts.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Overview" subtitle="Marketplace activity and shortcuts.">
      <AdminDashboardView />
    </AdminLayout>
  );
}
