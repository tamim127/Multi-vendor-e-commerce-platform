import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminSellerDetailView } from '@/features/admin';

export const metadata: Metadata = { title: 'Seller details | Aureon Admin' };

export default async function Page({
  params,
}: {
  params: Promise<{ sellerId: string }>;
}): Promise<React.JSX.Element> {
  const { sellerId } = await params;
  return (
    <AdminLayout title="Seller details">
      <AdminSellerDetailView sellerId={decodeURIComponent(sellerId)} />
    </AdminLayout>
  );
}
