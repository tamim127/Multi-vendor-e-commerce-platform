import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminOrderDetailView } from '@/features/admin';

export const metadata: Metadata = { title: 'Order details | Aureon Admin' };

export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}): Promise<React.JSX.Element> {
  const { orderId } = await params;
  return (
    <AdminLayout title="Order details">
      <AdminOrderDetailView orderId={decodeURIComponent(orderId)} />
    </AdminLayout>
  );
}
