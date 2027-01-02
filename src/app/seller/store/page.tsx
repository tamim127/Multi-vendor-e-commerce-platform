import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout, SellerStoreView } from '@/features/seller';

export const metadata: Metadata = {
  title: 'Store settings | Aureon Seller Console',
  description: 'How your store appears to buyers.',
};

export default function Page(): React.JSX.Element {
  return (
    <SellerLayout title="Store settings" subtitle="How your store appears to buyers.">
      <SellerStoreView />
    </SellerLayout>
  );
}
