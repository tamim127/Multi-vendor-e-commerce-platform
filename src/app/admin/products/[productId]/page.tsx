import * as React from 'react';
import type { Metadata } from 'next';
import { AdminLayout, AdminProductDetailView } from '@/features/admin';

export const metadata: Metadata = { title: 'Product details | Aureon Admin' };

export default async function Page({
  params,
}: {
  params: Promise<{ productId: string }>;
}): Promise<React.JSX.Element> {
  const { productId } = await params;
  return (
    <AdminLayout title="Product details">
      <AdminProductDetailView productId={decodeURIComponent(productId)} />
    </AdminLayout>
  );
}
