import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout, SellerOrderDetailView } from '@/features/seller';

export const metadata: Metadata = { title: 'Package | Aureon Seller Console' };

export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}): Promise<React.JSX.Element> {
  const { orderId } = await params;
  return (
    <SellerLayout title="Package details">
      <SellerOrderDetailView orderId={decodeURIComponent(orderId)} />
    </SellerLayout>
  );
}
