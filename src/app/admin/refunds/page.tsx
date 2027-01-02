import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminRefundsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Refunds | Aureon Admin',
  description: 'Decide refund requests.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Refunds" subtitle="Decide refund requests.">
      <AdminRefundsView />
    </AdminLayout>
  );
}
