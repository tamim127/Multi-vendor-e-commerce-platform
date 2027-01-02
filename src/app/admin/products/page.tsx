import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminProductsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Products | Aureon Admin',
  description: 'Moderate the catalog.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Products" subtitle="Moderate the catalog.">
      <AdminProductsView />
    </AdminLayout>
  );
}
