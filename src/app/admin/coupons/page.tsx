import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminCouponsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Coupons | Aureon Admin',
  description: 'Codes buyers enter at checkout.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Coupons" subtitle="Codes buyers enter at checkout.">
      <AdminCouponsView />
    </AdminLayout>
  );
}
