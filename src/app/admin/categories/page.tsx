import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminCategoriesView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Categories | Aureon Admin',
  description: 'Organise the catalog.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Categories" subtitle="Organise the catalog.">
      <AdminCategoriesView />
    </AdminLayout>
  );
}
