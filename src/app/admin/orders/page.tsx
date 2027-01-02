import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminOrdersView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Orders | Aureon Admin',
  description: 'Every order on the marketplace.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Orders" subtitle="Every order on the marketplace.">
      <AdminOrdersView />
    </AdminLayout>
  );
}
