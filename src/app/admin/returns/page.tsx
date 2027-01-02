import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminReturnsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Returns | Aureon Admin',
  description: 'Decide return requests.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Returns" subtitle="Decide return requests.">
      <AdminReturnsView />
    </AdminLayout>
  );
}
