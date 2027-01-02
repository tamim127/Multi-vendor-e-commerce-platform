import * as React from 'react';
import type { Metadata } from 'next';
import { SellerLayout, SellerDashboardView } from '@/features/seller';

export const metadata: Metadata = {
  title: 'Dashboard | Aureon Seller Console',
  description: 'Your store at a glance.',
};

export default function Page(): React.JSX.Element {
  return (
    <SellerLayout title="Dashboard" subtitle="Your store at a glance.">
      <SellerDashboardView />
    </SellerLayout>
  );
}
