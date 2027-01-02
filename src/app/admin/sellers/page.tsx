import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminSellersView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Sellers | Aureon Admin',
  description: 'Approve, reject or suspend stores.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Sellers" subtitle="Approve, reject or suspend stores.">
      <AdminSellersView />
    </AdminLayout>
  );
}
