import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout, SellerOrdersView } from '@/features/seller';

export const metadata: Metadata = {
  title: 'Orders | Aureon Seller Console',
  description: 'Fulfil the packages buyers ordered from you.',
};

export default function Page(): React.JSX.Element {
  return (
    <SellerLayout title="Orders" subtitle="Fulfil the packages buyers ordered from you.">
      <SellerOrdersView />
    </SellerLayout>
  );
}
