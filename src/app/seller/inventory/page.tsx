import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout, SellerInventoryView } from '@/features/seller';

export const metadata: Metadata = {
  title: 'Inventory | Aureon Seller Console',
  description: 'Stock on hand, reserved and available.',
};

export default function Page(): React.JSX.Element {
  return (
    <SellerLayout title="Inventory" subtitle="Stock on hand, reserved and available.">
      <SellerInventoryView />
    </SellerLayout>
  );
}
