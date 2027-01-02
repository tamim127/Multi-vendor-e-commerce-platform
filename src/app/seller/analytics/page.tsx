import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout, SellerAnalyticsView } from '@/features/seller';

export const metadata: Metadata = {
  title: 'Analytics | Aureon Seller Console',
  description: 'Paid sales from your store.',
};

export default function Page(): React.JSX.Element {
  return (
    <SellerLayout title="Analytics" subtitle="Paid sales from your store.">
      <SellerAnalyticsView />
    </SellerLayout>
  );
}
