import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminPromotionsView } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Promotions | Aureon Admin',
  description: 'Automatic discounts.',
};

export default function Page(): React.JSX.Element {
  return (
    <AdminLayout title="Promotions" subtitle="Automatic discounts.">
      <AdminPromotionsView />
    </AdminLayout>
  );
}
