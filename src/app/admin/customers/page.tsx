import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminCustomersView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Customers | Aureon Admin',
  description: 'Accounts and their status.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Customers" subtitle="Accounts and their status.">
      <AdminCustomersView />
    </AdminLayout>
  );
}
