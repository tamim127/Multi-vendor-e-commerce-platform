import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminCustomerDetailView } from '@/features/admin';

export const metadata: Metadata = { title: 'Customer details | Aureon Admin' };

export default async function Page({
  params,
}: {
  params: Promise<{ customerId: string }>;
}): Promise<React.JSX.Element> {
  const { customerId } = await params;
  return (
    <AdminLayout title="Customer details">
      <AdminCustomerDetailView customerId={decodeURIComponent(customerId)} />
    </AdminLayout>
  );
}
