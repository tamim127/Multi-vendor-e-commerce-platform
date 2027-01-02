import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout, SellerProductsView } from '@/features/seller';

export const metadata: Metadata = {
  title: 'Listings | Aureon Seller Console',
  description: 'Create listings and change prices.',
};

export default function Page(): React.JSX.Element {
  return (
    <SellerLayout title="Listings" subtitle="Create listings and change prices.">
      <SellerProductsView />
    </SellerLayout>
  );
}
